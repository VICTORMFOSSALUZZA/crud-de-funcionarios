import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Employee, EmployeeData } from '@crud-funcionarios/domain';
import { FakeEmployeeApiService } from '../../../testing/fake-employee-api.service';
import { FakeEmployeeConfirmation } from '../../../testing/fake-employee-confirmation';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import { EmployeeCreatePage } from './employee-create-page';

const valid: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};
const created: Employee = { ...valid, id: 'abc' };

describe('EmployeeCreatePage', () => {
  let fixture: ComponentFixture<EmployeeCreatePage>;
  let root: HTMLElement;
  let api: FakeEmployeeApiService;
  let confirmation: FakeEmployeeConfirmation;

  function field(id: string): HTMLInputElement | HTMLSelectElement {
    return root.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement;
  }

  async function fillValid(): Promise<void> {
    for (const [id, value] of Object.entries(valid)) {
      field(id).value = value;
      field(id).dispatchEvent(new Event(id === 'closingPeriod' ? 'change' : 'input'));
    }
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    (root.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'funcionarios', children: [] }]),
        { provide: EmployeeApiService, useClass: FakeEmployeeApiService },
        { provide: EmployeeConfirmation, useClass: FakeEmployeeConfirmation },
      ],
    });
    api = TestBed.inject(EmployeeApiService) as FakeEmployeeApiService;
    confirmation = TestBed.inject(EmployeeConfirmation) as FakeEmployeeConfirmation;
    fixture = TestBed.createComponent(EmployeeCreatePage);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('pede confirmação com os dados informados e só grava depois de confirmar', async () => {
    api.succeedWith(created);
    await fillValid();

    await submit();

    expect(confirmation.requests[0]?.data).toEqual(valid);
    expect(api.registered).toEqual([valid]);
  });

  it('volta para a listagem depois de gravar', async () => {
    api.succeedWith(created);
    await fillValid();

    await submit();

    expect(TestBed.inject(Router).url).toBe('/funcionarios');
  });

  it('continua no cadastro quando a gravação falha', async () => {
    api.failWith(new HttpErrorResponse({ status: 500 }));
    await fillValid();

    await submit();

    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('cancelar a confirmação não grava e mantém o formulário preenchido', async () => {
    confirmation.answer = false;
    await fillValid();

    await submit();

    expect(api.registered).toEqual([]);
    expect(field('name').value).toBe('Ana Souza');
    expect(root.querySelector('.alert')).toBeNull();
  });

  it('mostra no campo o erro 400 da API e mantém os dados digitados', async () => {
    const message = 'Nome "Ana Souza" inválido: recusado pela API';
    api.failWith(
      new HttpErrorResponse({ status: 400, error: { errors: [{ field: 'name', message }] } }),
    );
    await fillValid();

    await submit();

    expect(field('name').parentElement?.querySelector('.invalid-feedback')?.textContent).toContain(
      message,
    );
    expect(field('name').value).toBe('Ana Souza');
  });

  it('mostra um alerta genérico quando a API falha por outro motivo', async () => {
    api.failWith(new HttpErrorResponse({ status: 500 }));
    await fillValid();

    await submit();

    expect(root.querySelector('.alert-danger')?.textContent).toContain(
      'Não foi possível cadastrar',
    );
    expect(field('name').value).toBe('Ana Souza');
  });
});
