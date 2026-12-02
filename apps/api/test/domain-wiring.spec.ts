import { closingPeriodLabel } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';

describe('pacote de domínio na API', () => {
  it('é resolvido pelo nome do workspace', () => {
    expect(closingPeriodLabel('MONTHLY')).toBe('Mensal');
  });
});
