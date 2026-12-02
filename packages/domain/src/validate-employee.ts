import { validateClosingPeriod } from './closing-period-rule.js';
import type { ClosingPeriod } from './closing-period.js';
import type { EmployeeData, EmployeeDraft, FieldError } from './employee.js';
import { validateHireDate, validateTerminationDate } from './employment-period-rule.js';
import { validateName } from './name-rule.js';
import { isBlank, receivedText } from './received-value.js';
import { validateShiftEnd, validateShiftStart } from './shift-rule.js';

export type EmployeeValidation =
  { ok: true; value: EmployeeData } | { ok: false; errors: FieldError[] };

function collectErrors(draft: EmployeeDraft): FieldError[] {
  return [
    validateName(draft.name),
    validateHireDate(draft.hireDate),
    validateTerminationDate(draft.terminationDate, draft.hireDate),
    validateShiftStart(draft.shiftStart),
    validateShiftEnd(draft.shiftEnd, draft.shiftStart),
    validateClosingPeriod(draft.closingPeriod),
  ].filter((error): error is FieldError => error !== undefined);
}

function toEmployeeData(draft: EmployeeDraft): EmployeeData {
  return {
    name: receivedText(draft.name),
    hireDate: receivedText(draft.hireDate),
    ...(!isBlank(draft.terminationDate) && {
      terminationDate: receivedText(draft.terminationDate),
    }),
    shiftStart: receivedText(draft.shiftStart),
    shiftEnd: receivedText(draft.shiftEnd),
    closingPeriod: receivedText(draft.closingPeriod) as ClosingPeriod,
  };
}

/**
 * Ponto único de validação do funcionário, usado pela API antes de gravar e pelos validadores
 * do formulário Angular. Nunca lança: devolve o funcionário normalizado ou a lista de erros.
 *
 * @example
 * const result = validateEmployee({ name: 'Ana', hireDate: '2026-01-10', ... });
 * if (!result.ok) console.log(result.errors); // [{ field: 'shiftEnd', message: '...' }]
 */
export function validateEmployee(draft: EmployeeDraft): EmployeeValidation {
  const errors = collectErrors(draft);
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: toEmployeeData(draft) };
}
