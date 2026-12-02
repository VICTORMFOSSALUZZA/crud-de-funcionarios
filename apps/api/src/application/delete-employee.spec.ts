import type { EmployeeData } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { FixedClock } from '../../test/support/fixed-clock.js';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import type { AuditActor } from './audit-actor.js';
import { DeleteEmployee } from './delete-employee.js';
import { EmployeeNotFoundError } from './employee-not-found-error.js';

const data: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

const actor: AuditActor = { username: 'carla.admin' };

describe('DeleteEmployee', () => {
  it('marca o funcionário como excluído no instante informado pelo relógio', async () => {
    const repository = new InMemoryEmployeeRepository();
    const created = await repository.create(data, 'ana.admin');
    const now = new Date('2026-12-01T10:30:00.000Z');

    await new DeleteEmployee(repository, new FixedClock(now)).execute(created.id, actor);

    expect(repository.deletions.get(created.id)).toEqual(now);
  });

  it('registra o usuário que excluiu', async () => {
    const repository = new InMemoryEmployeeRepository();
    const created = await repository.create(data, 'ana.admin');

    await new DeleteEmployee(repository, new FixedClock()).execute(created.id, actor);

    expect(repository.audits.get(created.id)).toEqual({
      createdBy: 'ana.admin',
      updatedBy: 'ana.admin',
      deletedBy: 'carla.admin',
    });
  });

  it('lança EmployeeNotFoundError citando o id quando o funcionário não existe', async () => {
    const useCase = new DeleteEmployee(new InMemoryEmployeeRepository(), new FixedClock());

    const attempt = useCase.execute('emp-9', actor);

    await expect(attempt).rejects.toBeInstanceOf(EmployeeNotFoundError);
    await expect(attempt).rejects.toThrow('"emp-9"');
  });

  it('lança EmployeeNotFoundError ao excluir de novo um funcionário já excluído', async () => {
    const repository = new InMemoryEmployeeRepository();
    const created = await repository.create(data, 'ana.admin');
    const useCase = new DeleteEmployee(repository, new FixedClock());
    await useCase.execute(created.id, actor);

    await expect(useCase.execute(created.id, actor)).rejects.toBeInstanceOf(EmployeeNotFoundError);
  });
});
