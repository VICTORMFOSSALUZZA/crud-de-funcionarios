import { describe, expect, it } from 'vitest';
import { isBlank, quoteReceived, receivedText } from './received-value.js';

describe('valor recebido', () => {
  it.each([undefined, null, '', '   '])('trata %j como não informado', (value) => {
    expect(isBlank(value)).toBe(true);
    expect(quoteReceived(value)).toBe('vazio');
  });

  it('aparar e citar entre aspas o que foi informado', () => {
    expect(receivedText('  Ana ')).toBe('Ana');
    expect(quoteReceived(' 25:00 ')).toBe('"25:00"');
    expect(isBlank('Ana')).toBe(false);
  });

  it('converte valores que não são texto', () => {
    expect(receivedText(42)).toBe('42');
  });
});
