import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeeData } from '@crud-funcionarios/domain';
import { EmployeeForm } from './employee-form';

const validData: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('EmployeeForm', () => {
  let fixture: ComponentFixture<EmployeeForm>;
  let root: HTMLElement;

  function field(id: string): HTMLInputElement | HTMLSelectElement {
    return root.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement;
  }

  function feedbackOf(id: string): string | null | undefined {
    return field(id).parentElement?.querySelector('.invalid-feedback')?.textContent;
  }

  async function type(id: string, value: string): Promise<void> {
    const element = field(id);
    element.value = value;
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input'));
    await fixture.whenStable();
  }

  async function fillValid(): Promise<void> {
    await type('name', validData.name);
    await type('hireDate', validData.hireDate);
    await type('shiftStart', validData.shiftStart);
    await type('shiftEnd', validData.shiftEnd);
    await type('closingPeriod', validData.closingPeriod);
  }

  function saveButton(): HTMLButtonElement {
    return root.querySelector('button[type="submit"]') as HTMLButtonElement;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(EmployeeForm);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('usa inputs nativos de data e hora', () => {
    expect(field('hireDate').type).toBe('date');
    expect(field('terminationDate').type).toBe('date');
    expect(field('shiftStart').type).toBe('time');
    expect(field('shiftEnd').type).toBe('time');
  });

  it('lista a periodicidade com rótulos em português', () => {
    const labels = Array.from(field('closingPeriod').querySelectorAll('option')).map((option) =>
      option.textContent?.trim(),
    );

    expect(labels).toEqual([
      'Selecione',
      'Mensal',
      'Bimestral',
      'Trimestral',
      'Semestral',
      'Anual',
    ]);
  });

  it('mantém o salvar bloqueado enquanto o formulário é inválido', async () => {
    expect(saveButton().disabled).toBe(true);

    await type('name', 'Ana Souza');

    expect(saveButton().disabled).toBe(true);
  });

  it('libera o salvar quando todos os campos obrigatórios são válidos', async () => {
    await fillValid();

    expect(saveButton().disabled).toBe(false);
  });

  it('mostra a mensagem do domínio no campo depois que ele é editado', async () => {
    await type('name', 'Ana 2');

    expect(feedbackOf('name')).toContain('Nome "Ana 2" inválido');
    expect(field('name').classList).toContain('is-invalid');
  });

  it('não mostra erro em campo intocado', () => {
    expect(root.querySelector('.invalid-feedback')).toBeNull();
  });

  it('revalida a demissão quando a admissão muda', async () => {
    await type('hireDate', '2026-01-10');
    await type('terminationDate', '2026-01-20');
    expect(field('terminationDate').classList).not.toContain('is-invalid');

    await type('hireDate', '2026-02-01');

    expect(field('terminationDate').classList).toContain('is-invalid');
  });

  it('emite os dados normalizados ao enviar, sem a demissão vazia', async () => {
    const emitted: EmployeeData[] = [];
    fixture.componentInstance.submitted.subscribe((data) => emitted.push(data));
    await fillValid();

    saveButton().click();

    expect(emitted).toEqual([validData]);
  });

  it('não emite nada enquanto inválido', () => {
    const emitted: EmployeeData[] = [];
    fixture.componentInstance.submitted.subscribe((data) => emitted.push(data));

    root.querySelector('form')?.dispatchEvent(new Event('submit'));

    expect(emitted).toEqual([]);
  });

  it('vem preenchido quando recebe initialValue (reuso na edição)', async () => {
    fixture.componentRef.setInput('initialValue', { ...validData, terminationDate: '2026-03-01' });
    await fixture.whenStable();

    expect(field('name').value).toBe('Ana Souza');
    expect(field('terminationDate').value).toBe('2026-03-01');
    expect(field('closingPeriod').value).toBe('MONTHLY');
    expect(saveButton().disabled).toBe(false);
  });

  it('usa o rótulo do botão informado e bloqueia durante o salvamento', async () => {
    await fillValid();
    fixture.componentRef.setInput('submitLabel', 'Salvar alterações');
    fixture.componentRef.setInput('saving', true);
    await fixture.whenStable();

    expect(saveButton().textContent).toContain('Salvar alterações');
    expect(saveButton().disabled).toBe(true);
  });

  it('mostra no campo o erro 400 vindo da API', async () => {
    await fillValid();

    fixture.componentInstance.applyServerErrors([{ field: 'name', message: 'Nome já recusado' }]);
    await fixture.whenStable();

    expect(feedbackOf('name')).toContain('Nome já recusado');
  });

  it('limpa o erro da API quando o campo é editado', async () => {
    await fillValid();
    fixture.componentInstance.applyServerErrors([{ field: 'name', message: 'Nome já recusado' }]);

    await type('name', 'Ana Souza Lima');

    expect(field('name').classList).not.toContain('is-invalid');
  });

  it('volta ao estado inicial ao ser reiniciado', async () => {
    await fillValid();

    fixture.componentInstance.reset();
    await fixture.whenStable();

    expect(field('name').value).toBe('');
    expect(root.querySelector('.invalid-feedback')).toBeNull();
  });

  it('mostra horas por dia assim que o expediente fica válido', async () => {
    await type('shiftStart', '08:00');
    await type('shiftEnd', '17:30');

    expect(root.textContent).toContain('Horas por dia: 9h 30min');
    expect(root.textContent).not.toContain('Dias trabalhados');
  });

  it('mostra dias trabalhados só com data de demissão e atualiza ao editar', async () => {
    await type('hireDate', '2026-01-10');
    await type('terminationDate', '2026-01-12');
    expect(root.textContent).toContain('Dias trabalhados: 3');

    await type('terminationDate', '');
    expect(root.textContent).not.toContain('Dias trabalhados');
  });
});
