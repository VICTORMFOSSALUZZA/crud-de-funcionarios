import type { Clock } from '../../src/application/clock.js';

/** Fake do relógio: sempre devolve o mesmo instante, para testes repetíveis. */
export class FixedClock implements Clock {
  constructor(private readonly instant: Date = new Date('2026-01-01T00:00:00.000Z')) {}

  now(): Date {
    return new Date(this.instant);
  }
}
