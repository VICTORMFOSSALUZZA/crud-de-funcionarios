import { closingPeriodLabel } from '@crud-funcionarios/domain';

describe('pacote de domínio na web', () => {
  it('é resolvido pelo nome do workspace', () => {
    expect(closingPeriodLabel('ANNUAL')).toBe('Anual');
  });
});
