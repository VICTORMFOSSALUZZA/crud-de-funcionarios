import { BEARER_SECURITY, errorRef, jsonResponse } from './operation-parts.js';
import { LIST_QUERY_PARAMETERS } from './parameters.js';
import { componentRef, type OpenApiPaths } from './openapi-types.js';

const EMPLOYEE_EXAMPLE = {
  id: '64b7f0c2a1b2c3d4e5f60718',
  name: 'Maria Fernanda Oliveira',
  hireDate: '2024-03-18',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

const TERMINATED_EXAMPLE = {
  id: '64b7f0c2a1b2c3d4e5f60719',
  name: "João D'Ávila Souza",
  hireDate: '2022-08-01',
  terminationDate: '2025-09-30',
  shiftStart: '09:00',
  shiftEnd: '18:00',
  closingPeriod: 'QUARTERLY',
};

const INPUT_EXAMPLE = {
  name: 'Maria Fernanda Oliveira',
  hireDate: '2024-03-18',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

const EMPLOYEE_BODY = {
  required: true,
  content: {
    'application/json': {
      schema: componentRef('schemas', 'EmployeeInput'),
      example: INPUT_EXAMPLE,
    },
  },
};

const LIST_OK = {
  description: 'Página de funcionários. Sem resultados, `items` vem vazio e `totalPages` é 0.',
  content: {
    'application/json': {
      schema: componentRef('schemas', 'EmployeePage'),
      example: {
        items: [EMPLOYEE_EXAMPLE, TERMINATED_EXAMPLE],
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    },
  },
};

/** Coleção `/employees`: listagem paginada com filtros e cadastro. */
export const EMPLOYEE_COLLECTION_PATH: OpenApiPaths = {
  '/employees': {
    get: {
      tags: ['Funcionários'],
      operationId: 'listEmployees',
      summary: 'Lista funcionários com paginação e filtros',
      description:
        'Ordena da admissão mais antiga à mais recente; empates saem por nome (sem diferenciar acento ou maiúsculas). ' +
        'Os filtros se combinam (E lógico).',
      security: BEARER_SECURITY,
      parameters: LIST_QUERY_PARAMETERS,
      responses: {
        '200': LIST_OK,
        '400': errorRef('InvalidQuery'),
        '401': errorRef('Unauthorized'),
        '500': errorRef('ServerError'),
      },
    },
    post: {
      tags: ['Funcionários'],
      operationId: 'createEmployee',
      summary: 'Cadastra um funcionário',
      description: 'Valida o corpo com as regras do domínio antes de gravar.',
      security: BEARER_SECURITY,
      requestBody: EMPLOYEE_BODY,
      responses: {
        '201': {
          description: 'Funcionário criado.',
          content: {
            'application/json': {
              schema: componentRef('schemas', 'Employee'),
              example: EMPLOYEE_EXAMPLE,
            },
          },
        },
        '400': errorRef('InvalidBody'),
        '401': errorRef('Unauthorized'),
        '413': errorRef('PayloadTooLarge'),
        '500': errorRef('ServerError'),
      },
    },
  },
};

const ID_PARAMETER = [componentRef('parameters', 'EmployeeId')];

/** Item `/employees/{id}`: consulta, substituição e exclusão. */
export const EMPLOYEE_ITEM_PATH: OpenApiPaths = {
  '/employees/{id}': {
    get: {
      tags: ['Funcionários'],
      operationId: 'getEmployee',
      summary: 'Consulta um funcionário',
      security: BEARER_SECURITY,
      parameters: ID_PARAMETER,
      responses: {
        '200': jsonResponse('Funcionário encontrado.', 'Employee'),
        '401': errorRef('Unauthorized'),
        '404': errorRef('NotFound'),
        '500': errorRef('ServerError'),
      },
    },
    put: {
      tags: ['Funcionários'],
      operationId: 'updateEmployee',
      summary: 'Substitui os dados de um funcionário',
      description:
        'Substituição completa: envie todos os campos obrigatórios; `terminationDate` omitido remove a demissão.',
      security: BEARER_SECURITY,
      parameters: ID_PARAMETER,
      requestBody: EMPLOYEE_BODY,
      responses: {
        '200': jsonResponse('Funcionário com os dados novos.', 'Employee'),
        '400': errorRef('InvalidBody'),
        '401': errorRef('Unauthorized'),
        '404': errorRef('NotFound'),
        '413': errorRef('PayloadTooLarge'),
        '500': errorRef('ServerError'),
      },
    },
    delete: {
      tags: ['Funcionários'],
      operationId: 'deleteEmployee',
      summary: 'Exclui um funcionário',
      description:
        'Exclusão lógica: o registro some da API (consulta, edição e listagem passam a responder como inexistente), mas continua gravado no banco.',
      security: BEARER_SECURITY,
      parameters: ID_PARAMETER,
      responses: {
        '204': { description: 'Funcionário excluído; sem corpo.' },
        '401': errorRef('Unauthorized'),
        '404': errorRef('NotFound'),
        '500': errorRef('ServerError'),
      },
    },
  },
};
