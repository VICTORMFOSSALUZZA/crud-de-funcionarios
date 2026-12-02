import { CLOSING_PERIODS, closingPeriodLabel } from '@crud-funcionarios/domain';
import { componentRef, type OpenApiSchema } from './openapi-types.js';

const DATE_PATTERN = '^\\d{4}-\\d{2}-\\d{2}$';
const TIME_PATTERN = '^([01]\\d|2[0-3]):[0-5]\\d$';

const ClosingPeriod: OpenApiSchema = {
  type: 'string',
  enum: [...CLOSING_PERIODS],
  description: CLOSING_PERIODS.map((code) => `\`${code}\`: ${closingPeriodLabel(code)}`).join('; '),
  example: 'MONTHLY',
};

const EmployeeInput: OpenApiSchema = {
  type: 'object',
  description:
    'Dados informados para cadastrar ou substituir um funcionário. Textos têm as pontas aparadas e ' +
    '`terminationDate` em branco equivale a omitido (funcionário ativo).',
  required: ['name', 'hireDate', 'shiftStart', 'shiftEnd', 'closingPeriod'],
  properties: {
    name: {
      type: 'string',
      minLength: 1,
      description: 'Apenas letras (com acento), espaços, apóstrofo e hífen; não aceita números.',
      example: 'Maria Fernanda Oliveira',
    },
    hireDate: {
      type: 'string',
      pattern: DATE_PATTERN,
      description: 'Data de admissão, um dia real do calendário em `YYYY-MM-DD`.',
      example: '2024-03-18',
    },
    terminationDate: {
      type: 'string',
      pattern: DATE_PATTERN,
      description:
        'Data de demissão em `YYYY-MM-DD`, igual ou posterior à admissão. Ausente enquanto o funcionário está ativo.',
      example: '2025-09-30',
    },
    shiftStart: {
      type: 'string',
      pattern: TIME_PATTERN,
      description: 'Início do expediente em `HH:mm`, entre 00:00 e 23:59.',
      example: '08:00',
    },
    shiftEnd: {
      type: 'string',
      pattern: TIME_PATTERN,
      description: 'Fim do expediente em `HH:mm`, estritamente posterior ao início.',
      example: '17:30',
    },
    closingPeriod: componentRef('schemas', 'ClosingPeriod'),
  },
};

const Employee: OpenApiSchema = {
  description: 'Funcionário cadastrado: os dados informados mais o identificador gerado.',
  allOf: [
    componentRef('schemas', 'EmployeeInput'),
    {
      type: 'object',
      required: ['id'],
      properties: {
        id: {
          type: 'string',
          description: 'Identificador gerado no cadastro (ObjectId do MongoDB em texto).',
          example: '64b7f0c2a1b2c3d4e5f60718',
        },
      },
    },
  ],
};

const EmployeePage: OpenApiSchema = {
  type: 'object',
  description: 'Uma página de funcionários, da admissão mais antiga à mais recente.',
  required: ['items', 'page', 'limit', 'total', 'totalPages'],
  properties: {
    items: { type: 'array', items: componentRef('schemas', 'Employee') },
    page: { type: 'integer', minimum: 1, description: 'Página devolvida.', example: 1 },
    limit: { type: 'integer', minimum: 1, description: 'Tamanho da página pedido.', example: 10 },
    total: {
      type: 'integer',
      minimum: 0,
      description: 'Funcionários que casam com os filtros, somando todas as páginas.',
      example: 42,
    },
    totalPages: {
      type: 'integer',
      minimum: 0,
      description: 'Número de páginas; zero quando nenhum funcionário casa com os filtros.',
      example: 5,
    },
  },
};

const Problem: OpenApiSchema = {
  type: 'object',
  description: 'Erro no formato RFC 9457, servido como `application/problem+json`.',
  required: ['type', 'title', 'status', 'detail', 'instance'],
  properties: {
    type: { type: 'string', enum: ['about:blank'], description: 'Sempre `about:blank`.' },
    title: { type: 'string', description: 'Frase padrão do status HTTP.', example: 'Not Found' },
    status: { type: 'integer', example: 404 },
    detail: {
      type: 'string',
      description: 'Explicação em português, citando o valor recebido quando há um.',
      example: 'Funcionário "64b7f0c2a1b2c3d4e5f60718" não encontrado',
    },
    instance: {
      type: 'string',
      description: 'Caminho da requisição, sem a query string.',
      example: '/api/employees/64b7f0c2a1b2c3d4e5f60718',
    },
    requestId: {
      type: 'string',
      description: 'Identificador da requisição, o mesmo que aparece nos logs do servidor.',
      example: 'c7a1d3de-5f1a-4f0e-9c3e-0a4d9a1f7b21',
    },
  },
};

const FieldError: OpenApiSchema = {
  type: 'object',
  required: ['field', 'message'],
  properties: {
    field: {
      type: 'string',
      description: 'Campo do corpo ou parâmetro de consulta recusado.',
      example: 'shiftEnd',
    },
    message: {
      type: 'string',
      example:
        'Hora de fim "08:00" não é posterior à hora de início "08:00": esperado fim depois do início',
    },
  },
};

const ValidationProblem: OpenApiSchema = {
  description: 'Problem details de validação: acrescenta `errors`, um item por campo recusado.',
  allOf: [
    componentRef('schemas', 'Problem'),
    {
      type: 'object',
      required: ['errors'],
      properties: { errors: { type: 'array', items: componentRef('schemas', 'FieldError') } },
    },
  ],
};

const LoginRequest: OpenApiSchema = {
  type: 'object',
  required: ['username', 'password'],
  properties: {
    username: { type: 'string', example: 'admin' },
    password: { type: 'string', format: 'password', example: 'admin-dev-123' },
  },
};

const LoginResponse: OpenApiSchema = {
  type: 'object',
  required: ['token'],
  properties: {
    token: {
      type: 'string',
      description: 'JWT (HS256) válido por 1 hora; envie em `Authorization: Bearer <token>`.',
      example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NGI3ZjBjMiJ9.assinatura',
    },
  },
};

const Health: OpenApiSchema = {
  type: 'object',
  required: ['status', 'version'],
  properties: {
    status: { type: 'string', enum: ['ok'], example: 'ok' },
    version: { type: 'string', description: 'Versão da API em execução.', example: '0.1.0' },
  },
};

export const SCHEMAS: Record<string, OpenApiSchema> = {
  ClosingPeriod,
  EmployeeInput,
  Employee,
  EmployeePage,
  Problem,
  FieldError,
  ValidationProblem,
  LoginRequest,
  LoginResponse,
  Health,
};
