import { describe, expect, it } from 'vitest';
import { validateShiftEnd, validateShiftStart } from './shift-rule.js';

describe('validateShiftStart', () => {
  it.each(['00:00', '08:30', '23:59'])('aceita %s', (value) => {
    expect(validateShiftStart(value)).toBeUndefined();
  });

  it.each([undefined, null, ''])('exige a hora de início quando recebe %j', (value) => {
    expect(validateShiftStart(value)).toEqual({
      field: 'shiftStart',
      message: 'Hora de início obrigatória: recebido vazio; esperado HH:mm entre 00:00 e 23:59',
    });
  });

  it.each(['25:00', '8:30', '08:60', '24:00', '08h30'])('recusa "%s"', (value) => {
    expect(validateShiftStart(value)).toEqual({
      field: 'shiftStart',
      message: `Hora de início "${value}" inválida: esperado HH:mm entre 00:00 e 23:59`,
    });
  });
});

describe('validateShiftEnd', () => {
  it('aceita fim estritamente posterior ao início', () => {
    expect(validateShiftEnd('17:30', '08:00')).toBeUndefined();
    expect(validateShiftEnd('08:01', '08:00')).toBeUndefined();
  });

  it('exige a hora de fim', () => {
    expect(validateShiftEnd('', '08:00')).toEqual({
      field: 'shiftEnd',
      message: 'Hora de fim obrigatória: recebido vazio; esperado HH:mm entre 00:00 e 23:59',
    });
  });

  it('recusa formato inválido', () => {
    expect(validateShiftEnd('25:00', '08:00')?.message).toBe(
      'Hora de fim "25:00" inválida: esperado HH:mm entre 00:00 e 23:59',
    );
  });

  it.each(['08:00', '07:59', '00:00'])('recusa fim "%s" que não é posterior a 08:00', (end) => {
    expect(validateShiftEnd(end, '08:00')).toEqual({
      field: 'shiftEnd',
      message: `Hora de fim "${end}" não é posterior à hora de início "08:00": esperado fim depois do início`,
    });
  });

  it('não compara quando o início está ausente ou inválido', () => {
    expect(validateShiftEnd('08:00', undefined)).toBeUndefined();
    expect(validateShiftEnd('08:00', '99:99')).toBeUndefined();
  });
});
