import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { toEmployee } from './employee-mapper.js';

const objectId = new Types.ObjectId('64b7f0c2a1b2c3d4e5f60718');

describe('toEmployee', () => {
  it('expõe o _id como id e remove os campos de persistência', () => {
    const employee = toEmployee({
      _id: objectId,
      name: 'Ana',
      hireDate: '2026-01-10',
      terminationDate: '2026-02-10',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      closingPeriod: 'ANNUAL',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    expect(employee).toEqual({
      id: '64b7f0c2a1b2c3d4e5f60718',
      name: 'Ana',
      hireDate: '2026-01-10',
      terminationDate: '2026-02-10',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      closingPeriod: 'ANNUAL',
    });
  });

  it('omite a data de demissão de quem está ativo', () => {
    const employee = toEmployee({
      _id: objectId,
      name: 'Ana',
      hireDate: '2026-01-10',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      closingPeriod: 'MONTHLY',
    });

    expect('terminationDate' in employee).toBe(false);
  });
});
