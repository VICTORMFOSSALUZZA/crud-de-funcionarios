import { compareCalendarDates, isCalendarDate } from './calendar.js';
import type { EmployeeField, FieldError } from './employee.js';
import { isBlank, quoteReceived, receivedText } from './received-value.js';

const DATE_SHAPE = 'data no formato YYYY-MM-DD';

function dateFormatError(field: EmployeeField, label: string, value: unknown): FieldError {
  return { field, message: `${label} ${quoteReceived(value)} inválida: esperado ${DATE_SHAPE}` };
}

/** Valida a data de admissão: obrigatória e um dia real em `YYYY-MM-DD`. */
export function validateHireDate(value: unknown): FieldError | undefined {
  if (isBlank(value)) {
    return {
      field: 'hireDate',
      message: `Data de admissão obrigatória: recebido vazio; esperado ${DATE_SHAPE}`,
    };
  }
  if (isCalendarDate(receivedText(value))) return undefined;
  return dateFormatError('hireDate', 'Data de admissão', value);
}

/**
 * Valida a data de demissão: opcional, mas, se informada, um dia real e nunca anterior à
 * admissão (o mesmo dia vale). Sem admissão utilizável não há o que comparar.
 */
export function validateTerminationDate(value: unknown, hireDate: unknown): FieldError | undefined {
  if (isBlank(value)) return undefined;
  const termination = receivedText(value);
  if (!isCalendarDate(termination)) {
    return dateFormatError('terminationDate', 'Data de demissão', value);
  }
  const hire = receivedText(hireDate);
  if (!isCalendarDate(hire) || compareCalendarDates(termination, hire) >= 0) return undefined;
  return {
    field: 'terminationDate',
    message: `Data de demissão "${termination}" anterior à data de admissão "${hire}": esperado data igual ou posterior à admissão`,
  };
}
