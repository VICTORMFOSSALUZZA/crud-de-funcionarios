import type { Clock } from '../../application/clock.js';

/** Relógio de produção: lê a hora do sistema a cada chamada. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
