import { compareTimesOfDay, isTimeOfDay } from './calendar.js';
import type { EmployeeField, FieldError } from './employee.js';
import { isBlank, quoteReceived, receivedText } from './received-value.js';

const TIME_SHAPE = 'HH:mm entre 00:00 e 23:59';

function validateTime(field: EmployeeField, label: string, value: unknown): FieldError | undefined {
  if (isBlank(value)) {
    return { field, message: `${label} obrigatória: recebido vazio; esperado ${TIME_SHAPE}` };
  }
  if (isTimeOfDay(receivedText(value))) return undefined;
  return { field, message: `${label} ${quoteReceived(value)} inválida: esperado ${TIME_SHAPE}` };
}

/** Valida a hora de início do expediente: obrigatória, `HH:mm`. */
export function validateShiftStart(value: unknown): FieldError | undefined {
  return validateTime('shiftStart', 'Hora de início', value);
}

/**
 * Valida a hora de fim: obrigatória, `HH:mm` e estritamente posterior ao início (igual não vale).
 * Sem início utilizável não há o que comparar.
 */
export function validateShiftEnd(value: unknown, shiftStart: unknown): FieldError | undefined {
  const formatError = validateTime('shiftEnd', 'Hora de fim', value);
  if (formatError) return formatError;
  const start = receivedText(shiftStart);
  const end = receivedText(value);
  if (!isTimeOfDay(start) || compareTimesOfDay(end, start) > 0) return undefined;
  return {
    field: 'shiftEnd',
    message: `Hora de fim "${end}" não é posterior à hora de início "${start}": esperado fim depois do início`,
  };
}
