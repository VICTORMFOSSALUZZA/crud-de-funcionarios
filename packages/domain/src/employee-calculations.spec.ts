import { describe, expect, it } from 'vitest';
import {
  calculateDailyWorkedTime,
  calculateEmployeeFigures,
  calculateWorkedDays,
  formatDailyWorkedTime,
} from './employee-calculations.js';

describe('calculateWorkedDays', () => {
  it('conta admissão e demissão', () => {
    expect(calculateWorkedDays('2026-01-01', '2026-01-31')).toBe(31);
  });

  it('mesma data vale 1', () => {
    expect(calculateWorkedDays('2026-06-15', '2026-06-15')).toBe(1);
  });

  it('um ano bissexto completo tem 366 dias', () => {
    expect(calculateWorkedDays('2024-01-01', '2024-12-31')).toBe(366);
  });

  it('sem demissão não há valor, e não zero', () => {
    expect(calculateWorkedDays('2026-01-01', undefined)).toBeUndefined();
    expect(calculateWorkedDays('2026-01-01', '')).toBeUndefined();
  });

  it('demissão anterior à admissão ou datas malformadas não têm valor', () => {
    expect(calculateWorkedDays('2026-02-01', '2026-01-01')).toBeUndefined();
    expect(calculateWorkedDays('01/01/2026', '2026-01-31')).toBeUndefined();
  });
});

describe('formatDailyWorkedTime', () => {
  it.each([
    [510, '8h 30min'],
    [480, '8h'],
    [45, '45min'],
    [1, '1min'],
    [60, '1h'],
    [1439, '23h 59min'],
  ])('%i minutos viram "%s"', (minutes, expected) => {
    expect(formatDailyWorkedTime(minutes)).toBe(expected);
  });
});

describe('calculateDailyWorkedTime', () => {
  it('formata o expediente', () => {
    expect(calculateDailyWorkedTime('08:00', '16:30')).toBe('8h 30min');
    expect(calculateDailyWorkedTime('08:00', '16:00')).toBe('8h');
    expect(calculateDailyWorkedTime('08:00', '08:45')).toBe('45min');
    expect(calculateDailyWorkedTime('00:00', '23:59')).toBe('23h 59min');
  });

  it('sem valor quando o fim não é posterior ao início ou falta hora', () => {
    expect(calculateDailyWorkedTime('08:00', '08:00')).toBeUndefined();
    expect(calculateDailyWorkedTime('17:00', '08:00')).toBeUndefined();
    expect(calculateDailyWorkedTime('', '08:00')).toBeUndefined();
  });
});

describe('calculateEmployeeFigures', () => {
  it('calcula os dois valores quando tudo está preenchido', () => {
    const figures = calculateEmployeeFigures({
      hireDate: '2026-01-10',
      terminationDate: '2026-01-12',
      shiftStart: '08:00',
      shiftEnd: '17:30',
    });

    expect(figures).toEqual({ workedDays: 3, dailyWorkedTime: '9h 30min' });
  });

  it('omite o que não dá para calcular', () => {
    const figures = calculateEmployeeFigures({
      hireDate: '2026-01-10',
      shiftStart: '08:00',
      shiftEnd: '07:00',
    });

    expect(figures).toEqual({});
  });
});
