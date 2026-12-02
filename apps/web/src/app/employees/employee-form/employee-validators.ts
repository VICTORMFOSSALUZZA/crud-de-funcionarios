import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { EmployeeDraft, EmployeeField, validateEmployee } from '@crud-funcionarios/domain';

function draftOf(control: AbstractControl, field: EmployeeField): EmployeeDraft {
  const siblings = control.parent?.getRawValue() as EmployeeDraft | undefined;
  return { ...siblings, [field]: control.value };
}

/**
 * Validador de um campo que delega ao domínio (a mesma `validateEmployee` da API). Regras entre
 * campos usam os valores do grupo pai. O erro vem em `{ domain: mensagem }`.
 */
export function domainFieldValidator(field: EmployeeField): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const result = validateEmployee(draftOf(control, field));
    if (result.ok) return null;
    const own = result.errors.find((error) => error.field === field);
    return own ? { domain: own.message } : null;
  };
}
