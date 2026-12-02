import { countDaysInclusive, minutesBetween } from './calendar.js';

const MINUTES_PER_HOUR = 60;

/** Campos de que os cálculos dependem; aceita tanto o funcionário validado quanto o rascunho do formulário. */
export interface EmployeeCalculationInput {
  hireDate?: string;
  terminationDate?: string;
  shiftStart?: string;
  shiftEnd?: string;
}

/** Valores derivados do funcionário; cada um só existe quando é calculável. Nunca são gravados. */
export interface EmployeeFigures {
  workedDays?: number;
  dailyWorkedTime?: string;
}

/**
 * Dias trabalhados: dias corridos entre admissão e demissão, contando os dois extremos.
 * Sem demissão, ou com datas inválidas ou invertidas, não há valor (`undefined`).
 */
export function calculateWorkedDays(
  hireDate: string | undefined,
  terminationDate: string | undefined,
): number | undefined {
  return countDaysInclusive(hireDate, terminationDate);
}

/**
 * Apresenta uma duração em minutos como horas e minutos em português.
 *
 * @example
 * formatDailyWorkedTime(510); // '8h 30min'
 */
export function formatDailyWorkedTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  const parts = [hours > 0 ? `${hours}h` : '', minutes > 0 ? `${minutes}min` : ''];
  return parts.filter(Boolean).join(' ');
}

/**
 * Horas por dia: duração do expediente já formatada. Sem valor (`undefined`) se alguma hora
 * for inválida ou o fim não for posterior ao início.
 */
export function calculateDailyWorkedTime(
  shiftStart: string | undefined,
  shiftEnd: string | undefined,
): string | undefined {
  const minutes = minutesBetween(shiftStart, shiftEnd);
  return minutes === undefined ? undefined : formatDailyWorkedTime(minutes);
}

/**
 * Reúne os dois valores derivados, para formulário e confirmação exibirem o mesmo resultado.
 */
export function calculateEmployeeFigures(input: EmployeeCalculationInput): EmployeeFigures {
  return {
    workedDays: calculateWorkedDays(input.hireDate, input.terminationDate),
    dailyWorkedTime: calculateDailyWorkedTime(input.shiftStart, input.shiftEnd),
  };
}
