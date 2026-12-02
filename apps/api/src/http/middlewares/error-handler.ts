import type { ErrorRequestHandler, Request, Response } from 'express';
import { InvalidCredentialsError } from '../../application/login-user.js';
import { EmployeeNotFoundError } from '../../application/employee-not-found-error.js';
import { EmployeeValidationError } from '../../application/register-employee.js';
import { InvalidListQueryError } from '../invalid-list-query-error.js';
import { buildProblem, buildValidationProblem, PROBLEM_CONTENT_TYPE } from '../problem-details.js';
import { respondProblem } from '../respond-problem.js';

interface ClientError {
  status: number;
  type?: string;
}

function asClientError(error: unknown): ClientError | undefined {
  const candidate = error as Partial<ClientError>;
  const { status } = candidate;
  if (typeof status !== 'number' || status < 400 || status > 499) return undefined;
  return { status, type: candidate.type };
}

function clientDetail(error: ClientError): string {
  if (error.type === 'entity.parse.failed') return 'Corpo da requisição não é um JSON válido';
  if (error.type === 'entity.too.large') return 'Corpo da requisição excede o tamanho permitido';
  return 'Requisição inválida';
}

function instanceOf(request: Request): string {
  return request.originalUrl.split('?')[0] ?? request.originalUrl;
}

function respondValidationProblem(
  error: EmployeeValidationError | InvalidListQueryError,
  request: Request,
  response: Response,
): void {
  const problem = buildValidationProblem(error.errors, instanceOf(request), String(request.id));
  response.status(400).type(PROBLEM_CONTENT_TYPE).json(problem);
}

function respondNotFoundProblem(
  error: EmployeeNotFoundError,
  request: Request,
  response: Response,
): void {
  const problem = buildProblem(404, error.message, instanceOf(request), String(request.id));
  response.status(404).type(PROBLEM_CONTENT_TYPE).json(problem);
}

/** Responde os erros de negócio conhecidos; devolve `false` quando o erro não é um deles. */
function respondBusinessProblem(error: unknown, request: Request, response: Response): boolean {
  if (error instanceof EmployeeValidationError || error instanceof InvalidListQueryError) {
    respondValidationProblem(error, request, response);
    return true;
  }
  if (error instanceof EmployeeNotFoundError) {
    respondNotFoundProblem(error, request, response);
    return true;
  }
  if (error instanceof InvalidCredentialsError) {
    respondProblem(request, response, 401, error.message);
    return true;
  }
  return false;
}

/**
 * Middleware central de erros: converte qualquer falha em problem+json.
 * Credencial de login errada vira 401. Validação do funcionário vira 400 com os erros por campo e funcionário inexistente vira 404;
 * erros 4xx do Express (JSON malformado, corpo grande) viram a resposta correspondente; o resto
 * vira 500 genérico, e o erro completo só vai para o log, nunca para o cliente.
 */
export const errorHandler: ErrorRequestHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (respondBusinessProblem(error, request, response)) return;
  const clientError = asClientError(error);
  const status = clientError?.status ?? 500;
  if (!clientError) request.log.error({ err: error }, 'erro não tratado na requisição');
  const detail = clientError ? clientDetail(clientError) : 'Erro interno do servidor';
  response
    .status(status)
    .type(PROBLEM_CONTENT_TYPE)
    .json(buildProblem(status, detail, instanceOf(request), String(request.id)));
};
