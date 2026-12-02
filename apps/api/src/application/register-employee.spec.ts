import type { EmployeeDraft } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import type { AuditActor } from './audit-actor.js';
import { EmployeeValidationError, RegisterEmployee } from './register-employee.js';

const validDraft: EmployeeDraft = {
  name: ' Maria D’Ávila ',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'QUARTERLY',
};

const actor: AuditActor = { username: 'ana.admin' };

describe('RegisterEmployee', () => {
  it('grava o funcionário validado e devolve com id', async () => {
    const repository = new InMemoryEmployeeRepository();

    const created = await new RegisterEmployee(repository).execute(validDraft, actor);

    expect(created).toEqual({
      id: 'emp-1',
      name: 'Maria D’Ávila',
      hireDate: '2026-01-10',
      shiftStart: '08:00',
      shiftEnd: '17:30',
      closingPeriod: 'QUARTERLY',
    });
    expect(repository.stored).toEqual([created]);
  });

  it('lança EmployeeValidationError com os erros por campo e não grava nada', async () => {
    const repository = new InMemoryEmployeeRepository();
    const register = new RegisterEmployee(repository);

    const attempt = register.execute({ ...validDraft, name: 'Ana 2', shiftEnd: '07:00' }, actor);

    await expect(attempt).rejects.toBeInstanceOf(EmployeeValidationError);
    await expect(attempt).rejects.toMatchObject({
      errors: [{ field: 'name' }, { field: 'shiftEnd' }],
    });
    expect(repository.stored).toEqual([]);
  });

  it('registra o usuário que cadastrou como autor da criação e da última alteração', async () => {
    const repository = new InMemoryEmployeeRepository();

    const created = await new RegisterEmployee(repository).execute(validDraft, actor);

    expect(repository.audits.get(created.id)).toEqual({
      createdBy: 'ana.admin',
      updatedBy: 'ana.admin',
    });
  });
});
