import { componentRef, type OpenApiResponse } from './openapi-types.js';

const PROBLEM_MEDIA_TYPE = 'application/problem+json';
const REQUEST_ID = 'c7a1d3de-5f1a-4f0e-9c3e-0a4d9a1f7b21';

/** Resposta de erro em `application/problem+json` com um exemplo realista. */
function problemResponse(
  description: string,
  schemaName: 'Problem' | 'ValidationProblem',
  example: object,
): OpenApiResponse {
  return {
    description,
    content: {
      [PROBLEM_MEDIA_TYPE]: { schema: componentRef('schemas', schemaName), example },
    },
  };
}

const Unauthorized: OpenApiResponse = {
  description:
    'Token ausente, malformado, adulterado ou expirado. O motivo exato não é detalhado; faça login de novo em `POST /auth/login`.',
  headers: {
    'WWW-Authenticate': {
      description: 'Esquema de autenticação esperado.',
      schema: { type: 'string', enum: ['Bearer'] },
    },
  },
  content: {
    [PROBLEM_MEDIA_TYPE]: {
      schema: componentRef('schemas', 'Problem'),
      example: {
        type: 'about:blank',
        title: 'Unauthorized',
        status: 401,
        detail: 'Token de acesso ausente; envie Authorization: Bearer <token>',
        instance: '/api/employees',
        requestId: REQUEST_ID,
      },
    },
  },
};

const NotFound = problemResponse(
  'Não existe funcionário ativo com esse `id`. Um `id` mal formado também resulta em 404, e funcionário excluído deixa de ser encontrado.',
  'Problem',
  {
    type: 'about:blank',
    title: 'Not Found',
    status: 404,
    detail: 'Funcionário "64b7f0c2a1b2c3d4e5f60718" não encontrado',
    instance: '/api/employees/64b7f0c2a1b2c3d4e5f60718',
    requestId: REQUEST_ID,
  },
);

const InvalidQuery = problemResponse(
  'Algum parâmetro de consulta é inválido; `errors` lista todos de uma vez, com o valor recebido e o formato esperado.',
  'ValidationProblem',
  {
    type: 'about:blank',
    title: 'Bad Request',
    status: 400,
    detail: 'Há campos inválidos; veja a lista em errors',
    instance: '/api/employees',
    requestId: REQUEST_ID,
    errors: [
      { field: 'limit', message: 'Limite "500" inválido; esperado inteiro entre 1 e 50' },
      { field: 'status', message: 'Situação "inativo" inválida; esperado active ou terminated' },
    ],
  },
);

const InvalidBody: OpenApiResponse = {
  description:
    'Corpo recusado. Regras do funcionário violadas vêm como `ValidationProblem` (com `errors` por campo); JSON malformado vem como `Problem` simples.',
  content: {
    [PROBLEM_MEDIA_TYPE]: {
      schema: {
        anyOf: [componentRef('schemas', 'ValidationProblem'), componentRef('schemas', 'Problem')],
      },
      examples: {
        camposInvalidos: {
          summary: 'Regras do funcionário violadas',
          value: {
            type: 'about:blank',
            title: 'Bad Request',
            status: 400,
            detail: 'Há campos inválidos; veja a lista em errors',
            instance: '/api/employees',
            requestId: REQUEST_ID,
            errors: [
              {
                field: 'name',
                message:
                  'Nome "João3" inválido: esperado letras, espaços, apóstrofo e hífen, sem números',
              },
              {
                field: 'shiftEnd',
                message:
                  'Hora de fim "07:00" não é posterior à hora de início "08:00": esperado fim depois do início',
              },
            ],
          },
        },
        jsonMalformado: {
          summary: 'Corpo que não é JSON',
          value: {
            type: 'about:blank',
            title: 'Bad Request',
            status: 400,
            detail: 'Corpo da requisição não é um JSON válido',
            instance: '/api/employees',
            requestId: REQUEST_ID,
          },
        },
      },
    },
  },
};

const PayloadTooLarge = problemResponse('Corpo maior que o limite de 100 kB.', 'Problem', {
  type: 'about:blank',
  title: 'Payload Too Large',
  status: 413,
  detail: 'Corpo da requisição excede o tamanho permitido',
  instance: '/api/employees',
  requestId: REQUEST_ID,
});

const TooManyRequests = problemResponse(
  'Limite de tentativas de login por IP excedido (10 a cada 15 minutos, contando também os acertos).',
  'Problem',
  {
    type: 'about:blank',
    title: 'Too Many Requests',
    status: 429,
    detail: 'Muitas tentativas de login; aguarde alguns minutos',
    instance: '/api/auth/login',
    requestId: REQUEST_ID,
  },
);

const ServerError = problemResponse(
  'Falha inesperada. A mensagem é genérica; o erro completo fica só no log do servidor.',
  'Problem',
  {
    type: 'about:blank',
    title: 'Internal Server Error',
    status: 500,
    detail: 'Erro interno do servidor',
    instance: '/api/employees',
    requestId: REQUEST_ID,
  },
);

export const RESPONSES: Record<string, OpenApiResponse> = {
  Unauthorized,
  NotFound,
  InvalidQuery,
  InvalidBody,
  PayloadTooLarge,
  TooManyRequests,
  ServerError,
};
