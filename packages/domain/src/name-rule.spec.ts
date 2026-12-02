import { describe, expect, it } from 'vitest';
import { validateName } from './name-rule.js';

describe('validateName', () => {
  it.each(['Ana', 'José da Silva', "D'Ávila", 'Ana-Maria', 'João Álvares Çelik', 'O’Neil', 'Zoë'])(
    'aceita "%s"',
    (name) => {
      expect(validateName(name)).toBeUndefined();
    },
  );

  it.each([undefined, null, '', '   '])('exige o nome quando recebe %j', (name) => {
    expect(validateName(name)).toEqual({
      field: 'name',
      message:
        'Nome obrigatório: recebido vazio; esperado letras, espaços, apóstrofo e hífen, sem números',
    });
  });

  it.each(['João3', '1234', 'Ana_Maria', 'Ana@', 'Ana.', '-Ana', "'Ana", '😀'])(
    'recusa "%s" citando o valor e o formato',
    (name) => {
      expect(validateName(name)).toEqual({
        field: 'name',
        message: `Nome "${name}" inválido: esperado letras, espaços, apóstrofo e hífen, sem números`,
      });
    },
  );

  it('recusa valor que não é texto', () => {
    expect(validateName(42)?.message).toContain('"42"');
  });
});
