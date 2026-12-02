import { describe, expect, it } from 'vitest';
import { validateHireDate, validateTerminationDate } from './employment-period-rule.js';

describe('validateHireDate', () => {
  it('aceita um dia válido', () => {
    expect(validateHireDate('2026-12-01')).toBeUndefined();
  });

  it.each([undefined, null, ''])('exige a data de admissão quando recebe %j', (value) => {
    expect(validateHireDate(value)).toEqual({
      field: 'hireDate',
      message: 'Data de admissão obrigatória: recebido vazio; esperado data no formato YYYY-MM-DD',
    });
  });

  it.each(['01/12/2026', '2026-02-30', '2026-12-01T00:00:00Z'])('recusa "%s"', (value) => {
    expect(validateHireDate(value)).toEqual({
      field: 'hireDate',
      message: `Data de admissão "${value}" inválida: esperado data no formato YYYY-MM-DD`,
    });
  });
});

describe('validateTerminationDate', () => {
  it.each([undefined, null, '', '  '])('é opcional: aceita %j', (value) => {
    expect(validateTerminationDate(value, '2026-01-10')).toBeUndefined();
  });

  it('aceita dia posterior à admissão', () => {
    expect(validateTerminationDate('2026-03-01', '2026-01-10')).toBeUndefined();
  });

  it('aceita a mesma data da admissão', () => {
    expect(validateTerminationDate('2026-01-10', '2026-01-10')).toBeUndefined();
  });

  it('recusa data anterior à admissão citando as duas', () => {
    expect(validateTerminationDate('2026-01-09', '2026-01-10')).toEqual({
      field: 'terminationDate',
      message:
        'Data de demissão "2026-01-09" anterior à data de admissão "2026-01-10": esperado data igual ou posterior à admissão',
    });
  });

  it('recusa formato inválido', () => {
    expect(validateTerminationDate('31/12/2026', '2026-01-10')).toEqual({
      field: 'terminationDate',
      message: 'Data de demissão "31/12/2026" inválida: esperado data no formato YYYY-MM-DD',
    });
  });

  it('não compara quando a admissão está ausente ou inválida', () => {
    expect(validateTerminationDate('2026-01-09', undefined)).toBeUndefined();
    expect(validateTerminationDate('2026-01-09', 'abc')).toBeUndefined();
  });
});
