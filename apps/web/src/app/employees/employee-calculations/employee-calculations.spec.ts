import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EmployeeCalculationInput } from '@crud-funcionarios/domain';
import { EmployeeCalculations } from './employee-calculations';

describe('EmployeeCalculations', () => {
  let fixture: ComponentFixture<EmployeeCalculations>;

  async function show(values: EmployeeCalculationInput): Promise<string> {
    fixture.componentRef.setInput('values', values);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(EmployeeCalculations);
  });

  it('mostra dias trabalhados e horas por dia quando ambos são calculáveis', async () => {
    const text = await show({
      hireDate: '2026-01-10',
      terminationDate: '2026-01-12',
      shiftStart: '08:00',
      shiftEnd: '17:30',
    });

    expect(text).toContain('Dias trabalhados: 3');
    expect(text).toContain('Horas por dia: 9h 30min');
  });

  it('não mostra dias trabalhados sem data de demissão', async () => {
    const text = await show({ hireDate: '2026-01-10', shiftStart: '08:00', shiftEnd: '16:00' });

    expect(text).not.toContain('Dias trabalhados');
    expect(text).toContain('Horas por dia: 8h');
  });

  it('não mostra horas por dia com expediente inválido', async () => {
    const text = await show({ shiftStart: '17:00', shiftEnd: '08:00' });

    expect(text).not.toContain('Horas por dia');
  });

  it('acompanha as mudanças dos valores', async () => {
    await show({ hireDate: '2026-01-10', terminationDate: '2026-01-10' });
    const updated = await show({ hireDate: '2026-01-10', terminationDate: '2026-02-09' });

    expect(updated).toContain('Dias trabalhados: 31');
  });

  it('fica vazio enquanto nada é calculável', async () => {
    expect((await show({})).trim()).toBe('');
  });
});
