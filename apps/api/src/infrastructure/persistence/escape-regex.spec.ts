import { describe, expect, it } from 'vitest';
import { escapeRegex } from './escape-regex.js';

describe('escapeRegex', () => {
  it('escapa os metacaracteres para casar como texto literal', () => {
    const literal = 'a.b*c+(d)[e]{1}|f^g$h?\\i';

    expect(new RegExp(escapeRegex(literal)).test(literal)).toBe(true);
    expect(new RegExp(escapeRegex('a.b')).test('aXb')).toBe(false);
  });

  it('não altera texto sem metacaracteres', () => {
    expect(escapeRegex('ana souza')).toBe('ana souza');
  });
});
