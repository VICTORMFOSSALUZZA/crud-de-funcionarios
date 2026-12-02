import { Component, effect, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import {
  CLOSING_PERIODS,
  ClosingPeriod,
  EmployeeData,
  EmployeeField,
  FieldError,
  closingPeriodLabel,
  validateEmployee,
} from '@crud-funcionarios/domain';
import { startWith } from 'rxjs';
import { EmployeeCalculations } from '../employee-calculations/employee-calculations';
import { buildEmployeeFormGroup } from './employee-form-group';

interface ClosingPeriodOption {
  code: ClosingPeriod;
  label: string;
}

/**
 * Formulário de funcionário usado no cadastro e na edição. Valida com o domínio e entrega os
 * dados pelo output `submitted`; confirmar e gravar é com quem usa o componente.
 */
@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, EmployeeCalculations],
  templateUrl: './employee-form.html',
})
export class EmployeeForm {
  readonly initialValue = input<EmployeeData>();
  readonly submitLabel = input('Cadastrar');
  readonly saving = input(false);
  readonly submitted = output<EmployeeData>();

  protected readonly form = buildEmployeeFormGroup();
  protected readonly closingPeriodOptions: ClosingPeriodOption[] = CLOSING_PERIODS.map((code) => ({
    code,
    label: closingPeriodLabel(code),
  }));

  /** Valor atual do formulário, para o painel de cálculos acompanhar a digitação. */
  readonly draft = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), {
    requireSync: true,
  });

  constructor() {
    this.revalidateWhenChanges('hireDate', 'terminationDate');
    this.revalidateWhenChanges('shiftStart', 'shiftEnd');
    effect(() => this.prefill(this.initialValue()));
  }

  /** Erros por campo devolvidos pela API (400), mostrados no controle de cada campo. */
  applyServerErrors(errors: FieldError[]): void {
    for (const { field, message } of errors) {
      this.form.controls[field].setErrors({ server: message });
      this.form.controls[field].markAsTouched();
    }
  }

  reset(): void {
    this.form.reset();
  }

  protected errorOf(field: EmployeeField): string | null {
    const control = this.form.controls[field];
    if (!control.touched && !control.dirty) return null;
    const errors = control.errors;
    return (errors?.['server'] ?? errors?.['domain'] ?? null) as string | null;
  }

  protected submit(): void {
    const result = validateEmployee(this.form.getRawValue());
    if (result.ok) this.submitted.emit(result.value);
  }

  // O validador de um campo lê o valor do outro, que o Angular não revalida sozinho.
  private revalidateWhenChanges(source: EmployeeField, dependent: EmployeeField): void {
    this.form.controls[source].valueChanges.subscribe(() => {
      this.form.controls[dependent].updateValueAndValidity({ emitEvent: false });
    });
  }

  private prefill(data: EmployeeData | undefined): void {
    if (!data) return;
    this.form.patchValue({ ...data, terminationDate: data.terminationDate ?? '' });
  }
}
