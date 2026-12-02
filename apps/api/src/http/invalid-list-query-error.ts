import type { QueryParamError } from './parse-employee-list-query.js';

/** Parâmetros de `GET /employees` recusados; o middleware de erros responde 400 com a lista. */
export class InvalidListQueryError extends Error {
  constructor(readonly errors: QueryParamError[]) {
    super(`Parâmetros inválidos: ${errors.map((error) => error.message).join('; ')}`);
    this.name = 'InvalidListQueryError';
  }
}
