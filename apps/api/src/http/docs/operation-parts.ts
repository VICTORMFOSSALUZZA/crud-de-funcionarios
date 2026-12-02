import { componentRef, type OpenApiResponse } from './openapi-types.js';

/** Exige o token Bearer emitido por `POST /auth/login`. */
export const BEARER_SECURITY = [{ bearerAuth: [] }];

/** Rota pública: `[]` desliga a segurança global do documento. */
export const NO_SECURITY: [] = [];

export function jsonResponse(description: string, schemaName: string): OpenApiResponse {
  return {
    description,
    content: { 'application/json': { schema: componentRef('schemas', schemaName) } },
  };
}

/** Referência a uma resposta de erro reutilizável de `components.responses`. */
export function errorRef(name: string): ReturnType<typeof componentRef> {
  return componentRef('responses', name);
}
