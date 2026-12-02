import type { FieldError } from './employee.js';
import { isBlank, quoteReceived, receivedText } from './received-value.js';

const EXPECTED_SHAPE = 'letras, espaços, apóstrofo e hífen, sem números';
// Começa por letra; \p{M} cobre acentos digitados como caractere combinado.
const NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’ -]*$/u;

/** Valida o nome do funcionário: obrigatório, só letras (com acento), espaço, apóstrofo e hífen. */
export function validateName(value: unknown): FieldError | undefined {
  if (isBlank(value)) {
    return {
      field: 'name',
      message: `Nome obrigatório: recebido vazio; esperado ${EXPECTED_SHAPE}`,
    };
  }
  if (NAME_PATTERN.test(receivedText(value))) return undefined;
  return {
    field: 'name',
    message: `Nome ${quoteReceived(value)} inválido: esperado ${EXPECTED_SHAPE}`,
  };
}
