import { describe, expect, it } from 'vitest';
import type { EmployeeDraft } from './employee.js';
import { validateEmployee } from './validate-employee.js';

const validDraft: EmployeeDraft = {
  name: '  Ana Souza ',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('validateEmployee', () => {
  it('devolve o funcionário normalizado quando tudo é válido', () => {
    expect(validateEmployee(validDraft)).toEqual({
      ok: true,
      value: {
        name: 'Ana Souza',
        hireDate: '2026-01-10',
        shiftStart: '08:00',
        shiftEnd: '17:30',
        closingPeriod: 'MONTHLY',
      },
    });
  });

  it('inclui a data de demissão quando informada e a omite quando vazia', () => {
    const withTermination = validateEmployee({ ...validDraft, terminationDate: '2026-02-01' });
    const blankTermination = validateEmployee({ ...validDraft, terminationDate: '' });

    expect(withTermination).toMatchObject({ ok: true, value: { terminationDate: '2026-02-01' } });
    expect(blankTermination.ok && 'terminationDate' in blankTermination.value).toBe(false);
  });

  it('reporta um erro por campo inválido, na ordem do formulário', () => {
    const result = validateEmployee({ name: '123', closingPeriod: 'X' });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors.map((error) => error.field)).toEqual([
      'name',
      'hireDate',
      'shiftStart',
      'shiftEnd',
      'closingPeriod',
    ]);
  });

  it('aplica as regras entre campos', () => {
    const result = validateEmployee({
      ...validDraft,
      terminationDate: '2026-01-09',
      shiftEnd: '08:00',
    });

    expect(!result.ok && result.errors.map((error) => error.field)).toEqual([
      'terminationDate',
      'shiftEnd',
    ]);
  });

  it('aceita demissão no mesmo dia da admissão', () => {
    expect(validateEmployee({ ...validDraft, terminationDate: '2026-01-10' }).ok).toBe(true);
  });
});
