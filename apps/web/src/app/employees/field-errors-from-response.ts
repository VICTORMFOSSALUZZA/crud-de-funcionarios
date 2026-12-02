import { HttpErrorResponse } from '@angular/common/http';
import { EMPLOYEE_FIELDS, EmployeeField, FieldError } from '@crud-funcionarios/domain';

function isFieldError(entry: unknown): entry is FieldError {
  const candidate = entry as Partial<FieldError> | null;
  return (
    typeof candidate?.message === 'string' &&
    EMPLOYEE_FIELDS.includes(candidate.field as EmployeeField)
  );
}

/** Erros por campo do `problem+json` de um 400; qualquer outra falha devolve lista vazia (erro genérico). */
export function fieldErrorsFrom(error: unknown): FieldError[] {
  if (!(error instanceof HttpErrorResponse) || error.status !== 400) return [];
  const errors = (error.error as { errors?: unknown } | null)?.errors;
  return Array.isArray(errors) ? errors.filter(isFieldError) : [];
}
