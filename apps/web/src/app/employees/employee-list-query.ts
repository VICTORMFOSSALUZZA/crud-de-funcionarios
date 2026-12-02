import { Params, ParamMap } from '@angular/router';
import { ClosingPeriod, Employee, isClosingPeriod } from '@crud-funcionarios/domain';

export const EMPLOYEE_STATUSES = ['active', 'terminated'] as const;

/** Situação aceita pelo filtro da API: ativo é o funcionário sem data de demissão. */
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

/** Consulta da listagem, no mesmo formato dos parâmetros de `GET /api/employees`. */
export interface EmployeeListQuery {
  page: number;
  limit: number;
  name?: string;
  status?: EmployeeStatus;
  closingPeriod?: ClosingPeriod;
}

/** Resposta de `GET /api/employees`; `totalPages` é 0 quando nada casa com os filtros. */
export interface EmployeePage {
  items: Employee[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const PAGE_SIZE = 10;

export const DEFAULT_LIST_QUERY: EmployeeListQuery = { page: 1, limit: PAGE_SIZE };

function parsePage(text: string | null): number {
  const page = Number(text);
  return /^\d+$/.test(text ?? '') && page >= 1 ? page : DEFAULT_LIST_QUERY.page;
}

function parseStatus(text: string | null): EmployeeStatus | undefined {
  return EMPLOYEE_STATUSES.find((status) => status === text);
}

function parseClosingPeriod(text: string | null): ClosingPeriod | undefined {
  return isClosingPeriod(text) ? text : undefined;
}

/**
 * Lê a consulta dos parâmetros da URL (`?page=2&name=ana`). Valor inválido é ignorado, porque a
 * URL pode ser editada à mão e a tela deve abrir mesmo assim.
 *
 * @example
 * listQueryFromParams(convertToParamMap({ page: '2' })); // { page: 2, limit: 10 }
 */
export function listQueryFromParams(params: ParamMap): EmployeeListQuery {
  const name = params.get('name')?.trim();
  const status = parseStatus(params.get('status'));
  const closingPeriod = parseClosingPeriod(params.get('closingPeriod'));
  return {
    page: parsePage(params.get('page')),
    limit: PAGE_SIZE,
    ...(name && { name }),
    ...(status && { status }),
    ...(closingPeriod && { closingPeriod }),
  };
}

/**
 * Parâmetros de URL da consulta, sem o que é padrão (página 1, filtros vazios, limite fixo).
 *
 * @example
 * listQueryToParams({ page: 2, limit: 10, status: 'active' }); // { page: 2, status: 'active' }
 */
export function listQueryToParams(query: EmployeeListQuery): Params {
  return {
    ...(query.page > DEFAULT_LIST_QUERY.page && { page: query.page }),
    ...(query.name && { name: query.name }),
    ...(query.status && { status: query.status }),
    ...(query.closingPeriod && { closingPeriod: query.closingPeriod }),
  };
}

/** Indica se algum filtro (nome, situação ou periodicidade) está aplicado; a página não conta. */
export function hasActiveFilters(query: EmployeeListQuery): boolean {
  return Boolean(query.name || query.status || query.closingPeriod);
}
