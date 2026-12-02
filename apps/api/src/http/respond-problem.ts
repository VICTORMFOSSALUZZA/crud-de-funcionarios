import type { Request, Response } from 'express';
import { buildProblem, PROBLEM_CONTENT_TYPE } from './problem-details.js';

/** Caminho da requisição sem a query string, usado como `instance` do problem details. */
export function requestPath(request: Request): string {
  return request.originalUrl.split('?')[0] ?? request.originalUrl;
}

/** Responde um erro em `application/problem+json` com o id da requisição. */
export function respondProblem(
  request: Request,
  response: Response,
  status: number,
  detail: string,
): void {
  response
    .status(status)
    .type(PROBLEM_CONTENT_TYPE)
    .json(buildProblem(status, detail, requestPath(request), String(request.id)));
}
