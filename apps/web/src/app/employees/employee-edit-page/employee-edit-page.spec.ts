import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Employee } from '@crud-funcionarios/domain';
import { FakeEmployeeApiService } from '../../../testing/fake-employee-api.service';
import { FakeEmployeeConfirmation } from '../../../testing/fake-employee-confirmation';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import { EmployeeEditPage } from './employee-edit-page';

const current: Employee = {
  id: 'abc',
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  terminationDate: '2026-06-30',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('EmployeeEditPage', () => {
  let harness: RouterTestingHarness;
  let fixture: ComponentFixture<unknown>;
  let root: HTMLElement;
  let api: FakeEmployeeApiService;
  let confirmation: FakeEmployeeConfirmation;

  function field(id: string): HTMLInputElement | HTMLSelectElement {
    return root.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement;
  }

  async function open(id = 'abc'): Promise<void> {
    await harness.navigateByUrl(`/funcionarios/${id}/editar`, EmployeeEditPage);
    fixture = harness.fixture;
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function type(id: string, value: string): Promise<void> {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    (root.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'funcionarios/:id/editar', component: EmployeeEditPage },
          { path: 'funcionarios', children: [] },
        ]),
        { provide: EmployeeApiService, useClass: FakeEmployeeApiService },
        { provide: EmployeeConfirmation, useClass: FakeEmployeeConfirmation },
      ],
    });
    api = TestBed.inject(EmployeeApiService) as FakeEmployeeApiService;
    confirmation = TestBed.inject(EmployeeConfirmation) as FakeEmployeeConfirmation;
    harness = await RouterTestingHarness.create();
  });

  it('mostra o carregamento enquanto busca o funcionário do id da rota', async () => {
    await open('abc');

    expect(api.requestedIds).toEqual(['abc']);
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Carregando');
    expect(root.querySelector('form')).toBeNull();
  });

  it('abre o formulário preenchido com os dados atuais e o rótulo "Salvar alterações"', async () => {
    api.getSucceedsWith(current);

    await open();

    expect(field('name').value).toBe('Ana Souza');
    expect(field('hireDate').value).toBe('2026-01-10');
    expect(field('terminationDate').value).toBe('2026-06-30');
    expect(field('shiftEnd').value).toBe('17:30');
    expect(field('closingPeriod').value).toBe('MONTHLY');
    expect(root.querySelector('button[type="submit"]')?.textContent).toContain('Salvar alterações');
  });

  it('mostra os cálculos do funcionário carregado', async () => {
    api.getSucceedsWith(current);

    await open();

    expect(root.textContent).toContain('Dias trabalhados: 172');
    expect(root.textContent).toContain('Horas por dia: 9h 30min');
  });

  it('avisa que o funcionário não foi encontrado quando a API responde 404', async () => {
    api.getFailsWith(new HttpErrorResponse({ status: 404 }));

    await open('nao-existe');

    expect(root.querySelector('.alert-warning')?.textContent).toContain('não encontrado');
    expect(root.querySelector('form')).toBeNull();
  });

  it('mostra um alerta de erro quando a consulta falha por outro motivo', async () => {
    api.getFailsWith(new HttpErrorResponse({ status: 500 }));

    await open();

    expect(root.querySelector('.alert-danger')?.textContent).toContain('Não foi possível carregar');
    expect(root.querySelector('form')).toBeNull();
  });

  it('pede confirmação com os dados atualizados e só grava depois de confirmar', async () => {
    api.getSucceedsWith(current);
    api.updateSucceedsWith({ ...current, name: 'Ana Souza Lima' });
    await open();
    await type('name', 'Ana Souza Lima');

    await submit();

    expect(confirmation.requests[0]).toMatchObject({
      title: 'Confirmar alterações',
      data: { name: 'Ana Souza Lima', hireDate: '2026-01-10' },
    });
    expect(api.updated).toEqual([
      { id: 'abc', data: expect.objectContaining({ name: 'Ana Souza Lima' }) },
    ]);
  });

  it('volta para a listagem depois de salvar', async () => {
    api.getSucceedsWith(current);
    api.updateSucceedsWith(current);
    await open();

    await submit();

    expect(TestBed.inject(Router).url).toBe('/funcionarios');
  });

  it('cancelar a confirmação não grava e mantém o formulário editável', async () => {
    api.getSucceedsWith(current);
    confirmation.answer = false;
    await open();
    await type('name', 'Outro Nome');

    await submit();

    expect(api.updated).toEqual([]);
    expect(field('name').value).toBe('Outro Nome');
    expect(TestBed.inject(Router).url).toBe('/funcionarios/abc/editar');
  });

  it('mostra no campo o erro 400 da API e continua na edição', async () => {
    const message = 'Nome "Ana Souza" inválido: recusado pela API';
    api.getSucceedsWith(current);
    api.updateFailsWith(
      new HttpErrorResponse({ status: 400, error: { errors: [{ field: 'name', message }] } }),
    );
    await open();

    await submit();

    expect(field('name').parentElement?.querySelector('.invalid-feedback')?.textContent).toContain(
      message,
    );
    expect(TestBed.inject(Router).url).toBe('/funcionarios/abc/editar');
  });

  it('avisa quando o funcionário some antes de salvar (404 na gravação)', async () => {
    api.getSucceedsWith(current);
    api.updateFailsWith(new HttpErrorResponse({ status: 404 }));
    await open();

    await submit();

    expect(root.querySelector('.alert-warning')?.textContent).toContain('não encontrado');
    expect(root.querySelector('form')).toBeNull();
  });

  it('mostra um alerta genérico quando a gravação falha por outro motivo', async () => {
    api.getSucceedsWith(current);
    api.updateFailsWith(new HttpErrorResponse({ status: 500 }));
    await open();

    await submit();

    expect(root.querySelector('.alert-danger')?.textContent).toContain('Não foi possível salvar');
    expect(field('name').value).toBe('Ana Souza');
  });
});
