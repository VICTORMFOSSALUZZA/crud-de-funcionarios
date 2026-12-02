import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  EMPLOYEE_STATUSES,
  MAX_LIMIT,
} from '../../application/employee-list-query.js';
import { componentRef, type OpenApiParameter } from './openapi-types.js';

const EmployeeId: OpenApiParameter = {
  name: 'id',
  in: 'path',
  required: true,
  description: 'Identificador do funcionário, devolvido no cadastro e na listagem.',
  schema: { type: 'string' },
  example: '64b7f0c2a1b2c3d4e5f60718',
};

const Page: OpenApiParameter = {
  name: 'page',
  in: 'query',
  description: 'Página desejada, a partir de 1. Além da última página a lista vem vazia.',
  schema: { type: 'integer', minimum: 1, default: DEFAULT_PAGE },
};

const Limit: OpenApiParameter = {
  name: 'limit',
  in: 'query',
  description: 'Funcionários por página.',
  schema: { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT },
};

const NameFilter: OpenApiParameter = {
  name: 'name',
  in: 'query',
  description: 'Trecho do nome; ignora maiúsculas e acentos (`jose` encontra "José").',
  schema: { type: 'string', minLength: 1, maxLength: 100 },
  example: 'maria',
};

const StatusFilter: OpenApiParameter = {
  name: 'status',
  in: 'query',
  description: '`active`: sem data de demissão; `terminated`: com data de demissão.',
  schema: { type: 'string', enum: [...EMPLOYEE_STATUSES] },
};

const ClosingPeriodFilter: OpenApiParameter = {
  name: 'closingPeriod',
  in: 'query',
  description: 'Periodicidade de fechamento do funcionário.',
  schema: componentRef('schemas', 'ClosingPeriod'),
};

export const PARAMETERS: Record<string, OpenApiParameter> = {
  EmployeeId,
  Page,
  Limit,
  NameFilter,
  StatusFilter,
  ClosingPeriodFilter,
};

/** Parâmetros de consulta de `GET /employees`, na ordem em que aparecem na página. */
export const LIST_QUERY_PARAMETERS = [
  'Page',
  'Limit',
  'NameFilter',
  'StatusFilter',
  'ClosingPeriodFilter',
].map((name) => componentRef('parameters', name));
