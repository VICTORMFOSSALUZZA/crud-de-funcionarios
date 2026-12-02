import { describe, expect, it } from 'vitest';
import { CLOSING_PERIODS } from './closing-period.js';
import { validateClosingPeriod } from './closing-period-rule.js';

describe('validateClosingPeriod', () => {
  it.each(CLOSING_PERIODS)('aceita %s', (code) => {
    expect(validateClosingPeriod(code)).toBeUndefined();
  });

  it.each([undefined, null, ''])('exige a periodicidade quando recebe %j', (value) => {
    expect(validateClosingPeriod(value)).toEqual({
      field: 'closingPeriod',
      message:
        'Periodicidade obrigatória: recebido vazio; esperado um de MONTHLY, BIMONTHLY, QUARTERLY, SEMIANNUAL, ANNUAL',
    });
  });

  it.each(['Mensal', 'monthly', 'WEEKLY'])('recusa "%s"', (value) => {
    expect(validateClosingPeriod(value)).toEqual({
      field: 'closingPeriod',
      message: `Periodicidade "${value}" inválida: esperado um de MONTHLY, BIMONTHLY, QUARTERLY, SEMIANNUAL, ANNUAL`,
    });
  });
});
