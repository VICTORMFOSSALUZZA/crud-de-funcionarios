import { FormControl, FormGroup } from '@angular/forms';
import { EmployeeField } from '@crud-funcionarios/domain';
import { domainFieldValidator } from './employee-validators';

/** Valor bruto do formulário: tudo é texto, como entregam os inputs nativos de data e hora. */
export type EmployeeFormValue = { [Field in EmployeeField]: string };

export type EmployeeFormGroup = FormGroup<{ [Field in EmployeeField]: FormControl<string> }>;

function textControl(field: EmployeeField): FormControl<string> {
  return new FormControl('', { nonNullable: true, validators: domainFieldValidator(field) });
}

/** Monta o grupo do formulário de funcionário com os validadores vindos do domínio. */
export function buildEmployeeFormGroup(): EmployeeFormGroup {
  return new FormGroup({
    name: textControl('name'),
    hireDate: textControl('hireDate'),
    terminationDate: textControl('terminationDate'),
    shiftStart: textControl('shiftStart'),
    shiftEnd: textControl('shiftEnd'),
    closingPeriod: textControl('closingPeriod'),
  });
}
