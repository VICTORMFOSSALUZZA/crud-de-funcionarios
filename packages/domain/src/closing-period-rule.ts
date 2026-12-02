import { CLOSING_PERIODS, isClosingPeriod } from './closing-period.js';
import type { FieldError } from './employee.js';
import { isBlank, quoteReceived } from './received-value.js';

const EXPECTED_SHAPE = `um de ${CLOSING_PERIODS.join(', ')}`;

/** Valida a periodicidade de fechamento: obrigatória e um dos cinco códigos. */
export function validateClosingPeriod(value: unknown): FieldError | undefined {
  if (isBlank(value)) {
    return {
      field: 'closingPeriod',
      message: `Periodicidade obrigatória: recebido vazio; esperado ${EXPECTED_SHAPE}`,
    };
  }
  if (isClosingPeriod(value)) return undefined;
  return {
    field: 'closingPeriod',
    message: `Periodicidade ${quoteReceived(value)} inválida: esperado ${EXPECTED_SHAPE}`,
  };
}
