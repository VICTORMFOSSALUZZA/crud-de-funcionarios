import { STATUS_CODES } from 'node:http';

/** Corpo de erro no formato RFC 9457 (`application/problem+json`). */
export interface ProblemDetails {
  type: 'about:blank';
  title: string;
  status: number;
  detail: string;
  instance: string;
  requestId?: string;
}

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

/** Monta o problem details; com `type: about:blank` o título é a frase padrão do status HTTP. */
export function buildProblem(
  status: number,
  detail: string,
  instance: string,
  requestId?: string,
): ProblemDetails {
  const title = STATUS_CODES[status] ?? 'Error';
  return { type: 'about:blank', title, status, detail, instance, ...(requestId && { requestId }) };
}

/** Campo (ou parâmetro de consulta) recusado e o motivo, em português. */
export interface ProblemFieldError {
  field: string;
  message: string;
}

/** Problem details de validação: a extensão `errors` lista cada campo recusado e o motivo. */
export interface ValidationProblemDetails extends ProblemDetails {
  errors: ProblemFieldError[];
}

/** Monta o 400 de validação (funcionário ou parâmetros de consulta), com os erros por campo na extensão `errors`. */
export function buildValidationProblem(
  errors: ProblemFieldError[],
  instance: string,
  requestId?: string,
): ValidationProblemDetails {
  const detail = 'Há campos inválidos; veja a lista em errors';
  return { ...buildProblem(400, detail, instance, requestId), errors };
}
