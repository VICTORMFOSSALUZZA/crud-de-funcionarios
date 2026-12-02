import type { EmployeeData } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import { EmployeeNotFoundError } from './employee-not-found-error.js';
import { GetEmployee } from './get-employee.js';

const data: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('GetEmployee', () => {
  it('devolve o funcionário com o id pedido', async () => {
    const repository = new InMemoryEmployeeRepository();
    await repository.create({ ...data, name: 'Bruno Lima' }, 'ana.admin');
    const ana = await repository.create(data, 'ana.admin');

    expect(await new GetEmployee(repository).execute(ana.id)).toEqual(ana);
  });

  it('lança EmployeeNotFoundError com o id procurado quando não existe', async () => {
    const attempt = new GetEmployee(new InMemoryEmployeeRepository()).execute('emp-99');

    await expect(attempt).rejects.toBeInstanceOf(EmployeeNotFoundError);
    await expect(attempt).rejects.toThrow('"emp-99"');
  });
});
