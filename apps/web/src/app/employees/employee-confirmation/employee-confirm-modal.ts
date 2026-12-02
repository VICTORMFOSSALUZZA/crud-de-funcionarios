import { Component, inject } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import {
  calculateEmployeeFigures,
  closingPeriodLabel,
  formatCalendarDate,
} from '@crud-funcionarios/domain';
import { CONFIRMATION_REQUEST, ConfirmationRequest } from './confirmation-request';

/** Conteúdo do modal de confirmação: mostra os dados do funcionário e pede o aceite. */
@Component({
  selector: 'app-employee-confirm-modal',
  templateUrl: './employee-confirm-modal.html',
})
export class EmployeeConfirmModal {
  protected readonly request: ConfirmationRequest = inject(CONFIRMATION_REQUEST);
  protected readonly activeModal = inject(NgbActiveModal);

  protected readonly hireDate = formatCalendarDate(this.request.data.hireDate);
  protected readonly terminationDate = this.request.data.terminationDate
    ? formatCalendarDate(this.request.data.terminationDate)
    : 'Não informada';
  protected readonly shift = `${this.request.data.shiftStart} às ${this.request.data.shiftEnd}`;
  protected readonly figures = calculateEmployeeFigures(this.request.data);
  protected readonly closingPeriod = closingPeriodLabel(this.request.data.closingPeriod);
}
