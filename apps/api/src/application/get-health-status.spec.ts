import { describe, expect, it } from 'vitest';
import { GetHealthStatus } from './get-health-status.js';

describe('GetHealthStatus', () => {
  it('informa status ok e a versão recebida na construção', () => {
    const useCase = new GetHealthStatus('1.2.3');

    expect(useCase.execute()).toEqual({ status: 'ok', version: '1.2.3' });
  });
});
