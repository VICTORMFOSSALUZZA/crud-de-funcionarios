import { describe, expect, it } from 'vitest';
import {
  compareCalendarDates,
  compareTimesOfDay,
  countDaysInclusive,
  formatCalendarDate,
  isCalendarDate,
  isTimeOfDay,
  minutesBetween,
} from './calendar.js';

describe('isCalendarDate', () => {
  it.each(['2026-12-01', '2024-02-29', '1999-01-31'])('aceita %s', (text) => {
    expect(isCalendarDate(text)).toBe(true);
  });

  it.each([
    '2026-13-01',
    '2026-02-30',
    '2023-02-29',
    '2026-1-1',
    '01/12/2026',
    '2026-12-01T10:00:00Z',
    ' 2026-12-01',
    '',
  ])('recusa "%s"', (text) => {
    expect(isCalendarDate(text)).toBe(false);
  });

  it('recusa valores que não são texto', () => {
    expect(isCalendarDate(20261201)).toBe(false);
    expect(isCalendarDate(undefined)).toBe(false);
  });
});

describe('isTimeOfDay', () => {
  it.each(['00:00', '08:30', '23:59'])('aceita %s', (text) => {
    expect(isTimeOfDay(text)).toBe(true);
  });

  it.each(['24:00', '25:00', '08:60', '8:30', '08:30:00', '0830', ''])('recusa "%s"', (text) => {
    expect(isTimeOfDay(text)).toBe(false);
  });

  it('recusa valores que não são texto', () => {
    expect(isTimeOfDay(830)).toBe(false);
    expect(isTimeOfDay(null)).toBe(false);
  });
});

describe('comparações', () => {
  it('compara datas como dias puros, sem fuso', () => {
    expect(compareCalendarDates('2026-03-31', '2026-04-01')).toBeLessThan(0);
    expect(compareCalendarDates('2026-04-01', '2026-04-01')).toBe(0);
    expect(compareCalendarDates('2027-01-01', '2026-12-31')).toBeGreaterThan(0);
  });

  it('compara horas no mesmo dia', () => {
    expect(compareTimesOfDay('08:00', '17:30')).toBeLessThan(0);
    expect(compareTimesOfDay('08:00', '08:00')).toBe(0);
    expect(compareTimesOfDay('23:59', '00:00')).toBeGreaterThan(0);
  });
});

describe('formatCalendarDate', () => {
  it('apresenta o dia no formato brasileiro, sem deslocamento de fuso', () => {
    expect(formatCalendarDate('2026-12-01')).toBe('01/12/2026');
    expect(formatCalendarDate('2024-02-29')).toBe('29/02/2024');
  });
});

describe('countDaysInclusive', () => {
  it('conta os dois extremos', () => {
    expect(countDaysInclusive('2026-01-10', '2026-01-12')).toBe(3);
  });

  it('mesma data vale 1 dia', () => {
    expect(countDaysInclusive('2026-03-05', '2026-03-05')).toBe(1);
  });

  it('atravessa a virada de mês e de ano', () => {
    expect(countDaysInclusive('2026-01-31', '2026-02-01')).toBe(2);
    expect(countDaysInclusive('2025-12-31', '2026-01-01')).toBe(2);
  });

  it('considera o 29 de fevereiro de ano bissexto', () => {
    expect(countDaysInclusive('2024-02-28', '2024-03-01')).toBe(3);
    expect(countDaysInclusive('2023-02-28', '2023-03-01')).toBe(2);
  });

  it('não sofre com a troca de horário de verão', () => {
    expect(countDaysInclusive('2026-10-01', '2026-11-30')).toBe(61);
  });

  it('devolve undefined quando a ordem está invertida ou o texto é inválido', () => {
    expect(countDaysInclusive('2026-02-02', '2026-02-01')).toBeUndefined();
    expect(countDaysInclusive('2026-02-30', '2026-03-01')).toBeUndefined();
    expect(countDaysInclusive('', '2026-03-01')).toBeUndefined();
    expect(countDaysInclusive('2026-03-01', undefined)).toBeUndefined();
  });
});

describe('minutesBetween', () => {
  it('mede o intervalo em minutos', () => {
    expect(minutesBetween('08:00', '17:30')).toBe(570);
    expect(minutesBetween('09:15', '09:16')).toBe(1);
  });

  it('cobre o dia quase inteiro', () => {
    expect(minutesBetween('00:00', '23:59')).toBe(1439);
  });

  it('devolve undefined quando o fim não é posterior ao início', () => {
    expect(minutesBetween('08:00', '08:00')).toBeUndefined();
    expect(minutesBetween('17:00', '08:00')).toBeUndefined();
  });

  it('devolve undefined para horas inválidas', () => {
    expect(minutesBetween('24:00', '23:59')).toBeUndefined();
    expect(minutesBetween('08:00', '')).toBeUndefined();
    expect(minutesBetween(undefined, '08:00')).toBeUndefined();
  });
});
