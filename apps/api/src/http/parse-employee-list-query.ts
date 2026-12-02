import { CLOSING_PERIODS, isClosingPeriod } from '@crud-funcionarios/domain';
import type { ClosingPeriod } from '@crud-funcionarios/domain';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  EMPLOYEE_STATUSES,
  MAX_LIMIT,
  type EmployeeListQuery,
  type EmployeeStatus,
} from '../application/employee-list-query.js';

export type ListQueryParam = 'page' | 'limit' | 'name' | 'status' | 'closingPeriod';

/** Parâmetro de consulta recusado, com o motivo em português citando o valor recebido. */
export interface QueryParamError {
  field: ListQueryParam;
  message: string;
}

/** Parâmetros como chegam do Express: qualquer um pode faltar, repetir (lista) ou ter outro formato. */
export type RawListQuery = { [Param in ListQueryParam]?: unknown };

export type ListQueryParsing =
  { ok: true; value: EmployeeListQuery } | { ok: false; errors: QueryParamError[] };

/** Resultado de um parâmetro: em caso de erro, `value` traz o padrão e `error` explica a recusa. */
interface ParsedParam<Value> {
  value: Value;
  error?: QueryParamError;
}

interface ParamLabel {
  field: ListQueryParam;
  subject: string;
  adjective: string;
  expected: string;
}

const MAX_NAME_LENGTH = 100;

const PAGE_LABEL: ParamLabel = {
  field: 'page',
  subject: 'Página',
  adjective: 'inválida',
  expected: 'inteiro maior ou igual a 1',
};
const LIMIT_LABEL: ParamLabel = {
  field: 'limit',
  subject: 'Limite',
  adjective: 'inválido',
  expected: `inteiro entre 1 e ${MAX_LIMIT}`,
};
const NAME_LABEL: ParamLabel = {
  field: 'name',
  subject: 'Nome',
  adjective: 'inválido',
  expected: `até ${MAX_NAME_LENGTH} caracteres`,
};
const STATUS_LABEL: ParamLabel = {
  field: 'status',
  subject: 'Situação',
  adjective: 'inválida',
  expected: EMPLOYEE_STATUSES.join(' ou '),
};
const CLOSING_PERIOD_LABEL: ParamLabel = {
  field: 'closingPeriod',
  subject: 'Periodicidade',
  adjective: 'inválida',
  expected: `${CLOSING_PERIODS.slice(0, -1).join(', ')} ou ${CLOSING_PERIODS.at(-1)}`,
};

function presentReceived(raw: unknown): string {
  return typeof raw === 'string' ? `"${raw}"` : JSON.stringify(raw);
}

function rejection<Value>(label: ParamLabel, raw: unknown, fallback: Value): ParsedParam<Value> {
  const message = `${label.subject} ${presentReceived(raw)} ${label.adjective}; esperado ${label.expected}`;
  return { value: fallback, error: { field: label.field, message } };
}

function isAbsent(raw: unknown): boolean {
  return raw === undefined || (typeof raw === 'string' && raw.trim() === '');
}

function parseInteger(
  raw: unknown,
  label: ParamLabel,
  bounds: { max: number; fallback: number },
): ParsedParam<number> {
  if (isAbsent(raw)) return { value: bounds.fallback };
  const text = typeof raw === 'string' ? raw.trim() : '';
  const value = Number(text);
  const valid = /^\d+$/.test(text) && value >= 1 && value <= bounds.max;
  return valid ? { value } : rejection(label, raw, bounds.fallback);
}

function parseName(raw: unknown): ParsedParam<string | undefined> {
  if (isAbsent(raw)) return { value: undefined };
  const name = typeof raw === 'string' ? raw.trim() : '';
  return name === '' || name.length > MAX_NAME_LENGTH
    ? rejection(NAME_LABEL, raw, undefined)
    : { value: name };
}

function parseStatus(raw: unknown): ParsedParam<EmployeeStatus | undefined> {
  if (isAbsent(raw)) return { value: undefined };
  const status = EMPLOYEE_STATUSES.find((candidate) => candidate === raw);
  return status ? { value: status } : rejection(STATUS_LABEL, raw, undefined);
}

function parseClosingPeriod(raw: unknown): ParsedParam<ClosingPeriod | undefined> {
  if (isAbsent(raw)) return { value: undefined };
  return isClosingPeriod(raw) ? { value: raw } : rejection(CLOSING_PERIOD_LABEL, raw, undefined);
}

interface ParsedParams {
  page: ParsedParam<number>;
  limit: ParsedParam<number>;
  name: ParsedParam<string | undefined>;
  status: ParsedParam<EmployeeStatus | undefined>;
  closingPeriod: ParsedParam<ClosingPeriod | undefined>;
}

function parseParams(raw: RawListQuery): ParsedParams {
  return {
    page: parseInteger(raw.page, PAGE_LABEL, {
      max: Number.MAX_SAFE_INTEGER,
      fallback: DEFAULT_PAGE,
    }),
    limit: parseInteger(raw.limit, LIMIT_LABEL, { max: MAX_LIMIT, fallback: DEFAULT_LIMIT }),
    name: parseName(raw.name),
    status: parseStatus(raw.status),
    closingPeriod: parseClosingPeriod(raw.closingPeriod),
  };
}

function toQuery({ page, limit, name, status, closingPeriod }: ParsedParams): EmployeeListQuery {
  return {
    page: page.value,
    limit: limit.value,
    ...(name.value !== undefined && { name: name.value }),
    ...(status.value !== undefined && { status: status.value }),
    ...(closingPeriod.value !== undefined && { closingPeriod: closingPeriod.value }),
  };
}

/**
 * Lê e valida os parâmetros de `GET /employees`. Ausentes ou em branco assumem o padrão
 * (página 1, limite 10, sem filtros); o que for inválido vira erro por parâmetro com o valor
 * recebido e o formato esperado, todos de uma vez.
 */
export function parseEmployeeListQuery(raw: RawListQuery): ListQueryParsing {
  const params = parseParams(raw);
  const errors = Object.values(params).flatMap((param) => param.error ?? []);
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: toQuery(params) };
}
