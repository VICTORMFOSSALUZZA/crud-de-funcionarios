import { describe, expect, it } from 'vitest';
import { normalizeSearchText } from './normalize-search-text.js';

describe('normalizeSearchText', () => {
  it('passa para minúsculas', () => {
    expect(normalizeSearchText('ANA Souza')).toBe('ana souza');
  });

  it('remove acentos, inclusive o cedilha e o til', () => {
    expect(normalizeSearchText('João Conceição Éder')).toBe('joao conceicao eder');
  });

  it('trata o acento digitado como caractere combinado igual ao pré-composto', () => {
    expect(normalizeSearchText('Jose\u0301')).toBe(normalizeSearchText('José'));
  });

  it('preserva espaços, apóstrofo e hífen', () => {
    expect(normalizeSearchText("D'Ávila-Lima")).toBe("d'avila-lima");
  });

  it('devolve texto vazio para texto vazio', () => {
    expect(normalizeSearchText('')).toBe('');
  });
});
