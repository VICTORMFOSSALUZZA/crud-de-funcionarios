import { Component, computed, input } from '@angular/core';
import { EmployeeCalculationInput, calculateEmployeeFigures } from '@crud-funcionarios/domain';

/** Dias trabalhados e horas por dia, calculados na hora; cada linha só aparece quando há valor. Nada daqui vai para a API. */
@Component({
  selector: 'app-employee-calculations',
  templateUrl: './employee-calculations.html',
})
export class EmployeeCalculations {
  readonly values = input.required<EmployeeCalculationInput>();

  protected readonly figures = computed(() => calculateEmployeeFigures(this.values()));
}
