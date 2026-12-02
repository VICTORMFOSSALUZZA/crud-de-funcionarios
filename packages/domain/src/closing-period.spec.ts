import { describe, expect, it } from 'vitest';
import { CLOSING_PERIODS, closingPeriodLabel, isClosingPeriod } from './closing-period.js';

describe('periodicidade de fechamento', () => {
  it('lista os cinco códigos na ordem da menor para a maior periodicidade', () => {
    expect(CLOSING_PERIODS).toEqual(['MONTHLY', 'BIMONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL']);
  });

  it.each([
    ['MONTHLY', 'Mensal'],
    ['BIMONTHLY', 'Bimestral'],
    ['QUARTERLY', 'Trimestral'],
    ['SEMIANNUAL', 'Semestral'],
    ['ANNUAL', 'Anual'],
  ] as const)('rotula %s como %s', (code, label) => {
    expect(closingPeriodLabel(code)).toBe(label);
  });

  it('reconhece apenas códigos conhecidos', () => {
    expect(isClosingPeriod('QUARTERLY')).toBe(true);
    expect(isClosingPeriod('Trimestral')).toBe(false);
    expect(isClosingPeriod(undefined)).toBe(false);
  });
});
