import { Injectable, Injector, inject } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CONFIRMATION_REQUEST, ConfirmationRequest } from './confirmation-request';
import { EmployeeConfirmModal } from './employee-confirm-modal';

/** Modal de confirmação. Os componentes dependem desta classe, e não do NgbModal, para os testes usarem um fake. */
@Injectable({ providedIn: 'root' })
export class EmployeeConfirmation {
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);

  /** Resolve `true` se o usuário confirmou e `false` se cancelou ou fechou o modal. */
  async confirm(request: ConfirmationRequest): Promise<boolean> {
    const injector = Injector.create({
      providers: [{ provide: CONFIRMATION_REQUEST, useValue: request }],
      parent: this.injector,
    });
    const reference = this.modal.open(EmployeeConfirmModal, { injector, centered: true });
    return reference.result.then(
      () => true,
      () => false,
    );
  }
}
