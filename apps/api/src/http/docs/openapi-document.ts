import { EMPLOYEE_COLLECTION_PATH, EMPLOYEE_ITEM_PATH } from './employee-paths.js';
import type { OpenApiDocument } from './openapi-types.js';
import { PARAMETERS } from './parameters.js';
import { PUBLIC_PATHS } from './public-paths.js';
import { RESPONSES } from './responses.js';
import { SCHEMAS } from './schemas.js';

const DESCRIPTION = `API REST do cadastro de funcionários.

**Autenticação.** Chame \`POST /auth/login\` com o usuário e a senha do administrador, clique em
**Authorize** e cole o \`token\` recebido (o token vale 1 hora). Só \`/health\` e \`/auth/login\` são públicos.

**Erros.** Toda falha vem em \`application/problem+json\` (RFC 9457). Erros de validação acrescentam
\`errors\`, com um item \`{ field, message }\` por campo recusado.

**Formatos.** Datas em \`YYYY-MM-DD\` e horas em \`HH:mm\`, sem fuso.`;

const TAGS: OpenApiDocument['tags'] = [
  { name: 'Saúde', description: 'Verificação de disponibilidade.' },
  { name: 'Autenticação', description: 'Emissão do token de acesso.' },
  { name: 'Funcionários', description: 'Cadastro, consulta, edição e exclusão. Exige token.' },
];

const COMPONENTS: OpenApiDocument['components'] = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Token devolvido por `POST /auth/login`.',
    },
  },
  schemas: SCHEMAS,
  responses: RESPONSES,
  parameters: PARAMETERS,
};

/**
 * Monta o documento OpenAPI 3.1 da API. É a única descrição publicada do contrato: o teste de
 * contrato compara este documento com as rotas realmente registradas no Express.
 */
export function buildOpenApiDocument(version: string): OpenApiDocument {
  return {
    openapi: '3.1.0',
    info: { title: 'API de Funcionários', version, description: DESCRIPTION },
    servers: [{ url: '/api', description: 'Mesma origem de onde esta página foi carregada' }],
    tags: TAGS,
    paths: { ...PUBLIC_PATHS, ...EMPLOYEE_COLLECTION_PATH, ...EMPLOYEE_ITEM_PATH },
    components: COMPONENTS,
  };
}
