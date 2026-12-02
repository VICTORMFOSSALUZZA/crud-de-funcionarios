import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgbConfig } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationRequest } from './confirmation-request';
import { EmployeeConfirmation } from './employee-confirmation.service';

const request: ConfirmationRequest = {
  title: 'Confirmar cadastro',
  confirmLabel: 'Confirmar cadastro',
  data: {
    name: 'Ana Souza',
    hireDate: '2026-01-10',
    shiftStart: '08:00',
    shiftEnd: '17:30',
    closingPeriod: 'MONTHLY',
  },
};

describe('EmployeeConfirmation', () => {
  let service: EmployeeConfirmation;

  function modalButton(label: string): HTMLButtonElement {
    const buttons = Array.from(document.querySelectorAll('ngb-modal-window button'));
    return buttons.find((button) => button.textContent?.includes(label)) as HTMLButtonElement;
  }

  function opened(request: ConfirmationRequest): Promise<boolean> {
    const answer = service.confirm(request);
    TestBed.inject(ApplicationRef).tick();
    return answer;
  }

  beforeEach(() => {
    const config = new NgbConfig();
    config.animation = false;
    TestBed.configureTestingModule({ providers: [{ provide: NgbConfig, useValue: config }] });
    service = TestBed.inject(EmployeeConfirmation);
  });

  it('abre o modal com os dados e resolve true quando o usuário confirma', async () => {
    const answer = opened(request);

    expect(document.querySelector('ngb-modal-window')?.textContent).toContain('Ana Souza');
    modalButton('Confirmar cadastro').click();

    expect(await answer).toBe(true);
  });

  it('resolve false quando o usuário cancela', async () => {
    const answer = opened(request);

    modalButton('Cancelar').click();

    expect(await answer).toBe(false);
  });
});
