import moment from 'moment';

/**
 * Adaptador de calendário: único módulo do projeto que importa Moment.js (biblioteca em modo de
 * manutenção). Trocá-la depois exige mexer só aqui. Tudo é lido em UTC para que dia e hora
 * nunca sofram deslocamento de fuso.
 */

/** Dia puro, no formato `YYYY-MM-DD`. */
export type CalendarDate = string;

/** Hora do dia, no formato `HH:mm`. */
export type TimeOfDay = string;

const DATE_FORMAT = 'YYYY-MM-DD';
const TIME_FORMAT = 'HH:mm';

function parseStrict(value: unknown, format: string): moment.Moment | undefined {
  if (typeof value !== 'string') return undefined;
  const parsed = moment.utc(value, format, true);
  // O Moment aceita 24:00 e rola para o dia seguinte; reformatar expõe esse deslocamento.
  return parsed.isValid() && parsed.format(format) === value ? parsed : undefined;
}

/**
 * Indica se o texto é um dia real do calendário no formato `YYYY-MM-DD`.
 *
 * @example
 * isCalendarDate('2024-02-29'); // true
 * isCalendarDate('2023-02-29'); // false
 */
export function isCalendarDate(value: unknown): value is CalendarDate {
  return parseStrict(value, DATE_FORMAT) !== undefined;
}

/**
 * Indica se o texto é uma hora válida no formato `HH:mm` (00:00 a 23:59).
 */
export function isTimeOfDay(value: unknown): value is TimeOfDay {
  return parseStrict(value, TIME_FORMAT) !== undefined;
}

function difference(left: moment.Moment, right: moment.Moment): number {
  return left.valueOf() - right.valueOf();
}

/**
 * Compara dois dias já validados: negativo se `first` vem antes, zero se iguais, positivo se depois.
 */
export function compareCalendarDates(first: CalendarDate, second: CalendarDate): number {
  return difference(moment.utc(first, DATE_FORMAT, true), moment.utc(second, DATE_FORMAT, true));
}

/**
 * Compara duas horas já validadas do mesmo dia, com a mesma convenção de sinal.
 */
export function compareTimesOfDay(first: TimeOfDay, second: TimeOfDay): number {
  return difference(moment.utc(first, TIME_FORMAT, true), moment.utc(second, TIME_FORMAT, true));
}

/**
 * Apresenta um dia já validado como `DD/MM/YYYY`, para exibição ao usuário.
 */
export function formatCalendarDate(date: CalendarDate): string {
  return moment.utc(date, DATE_FORMAT, true).format('DD/MM/YYYY');
}

/**
 * Conta os dias corridos de `first` a `last`, incluindo os dois extremos. Devolve `undefined`
 * se algum texto não for um dia válido ou se `last` vier antes de `first`.
 *
 * @example
 * countDaysInclusive('2026-01-10', '2026-01-12'); // 3
 * countDaysInclusive('2026-03-05', '2026-03-05'); // 1
 */
export function countDaysInclusive(first: unknown, last: unknown): number | undefined {
  const start = parseStrict(first, DATE_FORMAT);
  const end = parseStrict(last, DATE_FORMAT);
  if (!start || !end || end.isBefore(start)) return undefined;
  return end.diff(start, 'days') + 1;
}

/**
 * Mede em minutos o intervalo de `first` a `last`, ambos no mesmo dia. Devolve `undefined` se
 * alguma hora for inválida ou se `last` não for estritamente posterior a `first`.
 */
export function minutesBetween(first: unknown, last: unknown): number | undefined {
  const start = parseStrict(first, TIME_FORMAT);
  const end = parseStrict(last, TIME_FORMAT);
  if (!start || !end || !end.isAfter(start)) return undefined;
  return end.diff(start, 'minutes');
}
