import { errorRef, jsonResponse, NO_SECURITY } from './operation-parts.js';
import { componentRef, type OpenApiPaths } from './openapi-types.js';

/** Rotas públicas: verificação de saúde e login. */
export const PUBLIC_PATHS: OpenApiPaths = {
  '/health': {
    get: {
      tags: ['Saúde'],
      operationId: 'getHealth',
      summary: 'Verifica se a API está no ar',
      description: 'Pública. Devolve a versão da API em execução.',
      security: NO_SECURITY,
      responses: { '200': jsonResponse('API no ar.', 'Health') },
    },
  },
  '/auth/login': {
    post: {
      tags: ['Autenticação'],
      operationId: 'login',
      summary: 'Entra com usuário e senha e recebe o token de acesso',
      description:
        'Pública. Use o `token` devolvido no botão **Authorize** desta página (sem o prefixo `Bearer`). ' +
        'Usuário inexistente e senha errada recebem a mesma resposta 401. A resposta não é cacheável (`Cache-Control: no-store`).',
      security: NO_SECURITY,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: componentRef('schemas', 'LoginRequest'),
            example: { username: 'admin', password: 'admin-dev-123' },
          },
        },
      },
      responses: {
        '200': jsonResponse('Credenciais corretas; token válido por 1 hora.', 'LoginResponse'),
        '401': {
          description: 'Usuário ou senha inválidos (a resposta não diz qual dos dois falhou).',
          content: {
            'application/problem+json': {
              schema: componentRef('schemas', 'Problem'),
              example: {
                type: 'about:blank',
                title: 'Unauthorized',
                status: 401,
                detail: 'Usuário ou senha inválidos',
                instance: '/api/auth/login',
                requestId: 'c7a1d3de-5f1a-4f0e-9c3e-0a4d9a1f7b21',
              },
            },
          },
        },
        '413': errorRef('PayloadTooLarge'),
        '429': errorRef('TooManyRequests'),
        '500': errorRef('ServerError'),
      },
    },
  },
};
