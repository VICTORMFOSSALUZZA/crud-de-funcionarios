import { TestBed } from '@angular/core/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FakeActiveModal } from '../../../testing/fake-active-modal';
import { CONFIRMATION_REQUEST, ConfirmationRequest } from './confirmation-request';
import { EmployeeConfirmModal } from './employee-confirm-modal';

const request: ConfirmationRequest = {
  title: 'Confirmar cadastro',
  confirmLabel: 'Confirmar cadastro',
  data: {
    name: 'Ana Souza',
    hireDate: '2026-01-10',
    shiftStart: '08:00',
    shiftEnd: '17:30',
    closingPeriod: 'QUARTERLY',
  },
};

describe('EmployeeConfirmModal', () => {
  let activeModal: FakeActiveModal;

  function render(data: ConfirmationRequest): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        { provide: CONFIRMATION_REQUEST, useValue: data },
        { provide: NgbActiveModal, useClass: FakeActiveModal },
      ],
    });
    activeModal = TestBed.inject(NgbActiveModal) as FakeActiveModal;
    const fixture = TestBed.createComponent(EmployeeConfirmModal);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function button(root: HTMLElement, label: string): HTMLButtonElement {
    const found = Array.from(root.querySelectorAll('button')).find((candidate) =>
      candidate.textContent?.includes(label),
    );
    return found as HTMLButtonElement;
  }

  it('lista os dados informados em português', () => {
    const text = render(request).textContent;

    expect(text).toContain('Confirmar cadastro');
    expect(text).toContain('Ana Souza');
    expect(text).toContain('10/01/2026');
    expect(text).toContain('08:00 às 17:30');
    expect(text).toContain('Trimestral');
  });

  it('indica que não há data de demissão quando ela não foi informada', () => {
    expect(render(request).textContent).toContain('Não informada');
  });

  it('mostra a data de demissão formatada quando informada', () => {
    const withTermination = {
      ...request,
      data: { ...request.data, terminationDate: '2026-03-01' },
    };

    expect(render(withTermination).textContent).toContain('01/03/2026');
  });

  it('mostra horas por dia, e dias trabalhados só com demissão', () => {
    const withTermination = {
      ...request,
      data: { ...request.data, terminationDate: '2026-01-12' },
    };

    const text = render(withTermination).textContent;

    expect(text).toContain('Horas por dia');
    expect(text).toContain('9h 30min');
    expect(text).toContain('Dias trabalhados');
    expect(text).toContain('3');
  });

  it('omite dias trabalhados quando o funcionário está ativo', () => {
    const text = render(request).textContent;

    expect(text).toContain('9h 30min');
    expect(text).not.toContain('Dias trabalhados');
  });

  it('confirmar fecha o modal com true', () => {
    button(render(request), 'Confirmar cadastro').click();

    expect(activeModal.closedWith).toEqual([true]);
  });

  it('cancelar dispensa o modal', () => {
    button(render(request), 'Cancelar').click();

    expect(activeModal.dismissCount).toBe(1);
    expect(activeModal.closedWith).toEqual([]);
  });

  describe('pedido de exclusão', () => {
    const deletion: ConfirmationRequest = {
      ...request,
      title: 'Excluir funcionário',
      confirmLabel: 'Excluir',
      message: 'O funcionário sairá da listagem.',
      danger: true,
    };

    it('mostra a mensagem do pedido e identifica o funcionário por nome e admissão', () => {
      const text = render(deletion).textContent;

      expect(text).toContain('Excluir funcionário');
      expect(text).toContain('O funcionário sairá da listagem.');
      expect(text).toContain('Ana Souza');
      expect(text).toContain('10/01/2026');
    });

    it('estiliza o botão de confirmar como perigo', () => {
      const confirm = button(render(deletion), 'Excluir');

      expect(confirm.classList).toContain('btn-danger');
      expect(confirm.classList).not.toContain('btn-primary');
    });
  });

  it('mantém o botão de confirmar primário e sem mensagem quando o pedido não é de perigo', () => {
    const root = render(request);

    expect(button(root, 'Confirmar cadastro').classList).toContain('btn-primary');
    expect(root.querySelector('.modal-body p')).toBeNull();
  });
});
