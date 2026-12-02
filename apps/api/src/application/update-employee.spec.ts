import type { EmployeeData, EmployeeDraft } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import type { AuditActor } from './audit-actor.js';
import { EmployeeNotFoundError } from './employee-not-found-error.js';
import { EmployeeValidationError } from './register-employee.js';
import { UpdateEmployee } from './update-employee.js';

const original: EmployeeDraft = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  terminationDate: '2026-06-30',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

const storedAna: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  terminationDate: '2026-06-30',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

async function repositoryWithAna(): Promise<{
  repository: InMemoryEmployeeRepository;
  id: string;
}> {
  const repository = new InMemoryEmployeeRepository();
  const { id } = await repository.create(storedAna, 'ana.admin');
  return { repository, id };
}

const editor: AuditActor = { username: 'bruno.editor' };

describe('UpdateEmployee', () => {
  it('substitui os dados validados e devolve o funcionário atualizado', async () => {
    const { repository, id } = await repositoryWithAna();

    const updated = await new UpdateEmployee(repository).execute(
      id,
      {
        ...original,
        terminationDate: undefined,
        name: ' Ana Souza Lima ',
        closingPeriod: 'QUARTERLY',
      },
      editor,
    );

    expect(updated).toEqual({
      id,
      name: 'Ana Souza Lima',
      hireDate: '2026-01-10',
      shiftStart: '08:00',
      shiftEnd: '17:30',
      closingPeriod: 'QUARTERLY',
    });
    expect(repository.stored).toEqual([updated]);
  });

  it('lança EmployeeValidationError com os erros por campo e não altera nada', async () => {
    const { repository, id } = await repositoryWithAna();
    const before = [...repository.stored];

    const attempt = new UpdateEmployee(repository).execute(
      id,
      { ...original, name: 'Ana 2', shiftEnd: '07:00' },
      editor,
    );

    await expect(attempt).rejects.toBeInstanceOf(EmployeeValidationError);
    await expect(attempt).rejects.toMatchObject({
      errors: [{ field: 'name' }, { field: 'shiftEnd' }],
    });
    expect(repository.stored).toEqual(before);
  });

  it('lança EmployeeNotFoundError quando o funcionário não existe', async () => {
    const attempt = new UpdateEmployee(new InMemoryEmployeeRepository()).execute(
      'emp-9',
      original,
      editor,
    );

    await expect(attempt).rejects.toBeInstanceOf(EmployeeNotFoundError);
  });

  it('valida antes de procurar o funcionário', async () => {
    const attempt = new UpdateEmployee(new InMemoryEmployeeRepository()).execute(
      'emp-9',
      {},
      editor,
    );

    await expect(attempt).rejects.toBeInstanceOf(EmployeeValidationError);
  });

  it('registra quem alterou sem trocar quem criou', async () => {
    const { repository, id } = await repositoryWithAna();

    await new UpdateEmployee(repository).execute(id, original, editor);

    expect(repository.audits.get(id)).toEqual({
      createdBy: 'ana.admin',
      updatedBy: 'bruno.editor',
    });
  });

  it('não registra autoria em edição recusada', async () => {
    const { repository, id } = await repositoryWithAna();

    await new UpdateEmployee(repository).execute(id, {}, editor).catch(() => undefined);

    expect(repository.audits.get(id)?.updatedBy).toBe('ana.admin');
  });
});
