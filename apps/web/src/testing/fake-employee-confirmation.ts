import { Injectable } from '@angular/core';
import { ConfirmationRequest } from '../app/employees/employee-confirmation/confirmation-request';
import { EmployeeConfirmation } from '../app/employees/employee-confirmation/employee-confirmation.service';

/** Fake da confirmação: guarda o que seria exibido e responde sim ou não, conforme o teste. */
@Injectable()
export class FakeEmployeeConfirmation extends EmployeeConfirmation {
  readonly requests: ConfirmationRequest[] = [];
  answer = true;

  override confirm(request: ConfirmationRequest): Promise<boolean> {
    this.requests.push(request);
    return Promise.resolve(this.answer);
  }
}
