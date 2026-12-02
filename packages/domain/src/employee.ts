import type { ClosingPeriod } from './closing-period.js';
import type { CalendarDate, TimeOfDay } from './calendar.js';

export const EMPLOYEE_FIELDS = [
  'name',
  'hireDate',
  'terminationDate',
  'shiftStart',
  'shiftEnd',
  'closingPeriod',
] as const;

export type EmployeeField = (typeof EMPLOYEE_FIELDS)[number];

/** Funcionário com todos os campos já validados; é o que o domínio entrega e o repositório guarda. */
export interface EmployeeData {
  name: string;
  hireDate: CalendarDate;
  terminationDate?: CalendarDate;
  shiftStart: TimeOfDay;
  shiftEnd: TimeOfDay;
  closingPeriod: ClosingPeriod;
}

/**
 * Entrada ainda não confiável (corpo da requisição ou valor do formulário): qualquer campo pode
 * faltar ou ter outro tipo, e a validação decide.
 */
export type EmployeeDraft = { [Field in EmployeeField]?: unknown };

/** Problema de validação de um campo, com mensagem em português pronta para exibir. */
export interface FieldError {
  field: EmployeeField;
  message: string;
}

/** Funcionário já gravado: os dados validados mais o identificador gerado pela persistência. */
export interface Employee extends EmployeeData {
  id: string;
}
