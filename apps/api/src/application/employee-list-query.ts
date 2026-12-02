import type { ClosingPeriod, Employee } from '@crud-funcionarios/domain';

export const EMPLOYEE_STATUSES = ['active', 'terminated'] as const;

/** Situação do funcionário: ativo é quem não tem data de demissão. */
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

/** Consulta paginada da listagem; `page` começa em 1 e os filtros ausentes não restringem nada. */
export interface EmployeeListQuery {
  page: number;
  limit: number;
  /** Trecho do nome; compara sem diferenciar maiúsculas nem acentos. */
  name?: string;
  status?: EmployeeStatus;
  closingPeriod?: ClosingPeriod;
}

/** Uma página de resultados e o total de funcionários que casam com os filtros, em todas as páginas. */
export interface EmployeePage {
  items: Employee[];
  total: number;
}
