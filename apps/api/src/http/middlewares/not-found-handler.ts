import type { RequestHandler } from 'express';
import { buildProblem, PROBLEM_CONTENT_TYPE } from '../problem-details.js';

/** Responde 404 em problem+json para qualquer rota que nenhum router tratou. */
export const notFoundHandler: RequestHandler = (request, response) => {
  const path = request.originalUrl.split('?')[0] ?? request.originalUrl;
  const detail = `Rota ${request.method} ${path} não encontrada`;
  response
    .status(404)
    .type(PROBLEM_CONTENT_TYPE)
    .json(buildProblem(404, detail, path, String(request.id)));
};
