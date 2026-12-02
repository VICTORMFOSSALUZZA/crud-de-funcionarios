import type { AuditActor } from './audit-actor.js';
import type { Clock } from './clock.js';
import type { EmployeeRepository } from './employee-repository.js';
import { EmployeeNotFoundError } from './employee-not-found-error.js';

/**
 * Caso de uso da exclusão lógica: marca o funcionário com `deletedAt` em vez de apagá-lo.
 * Lança `EmployeeNotFoundError` se o id não existe ou o funcionário já foi excluído.
 *
 * @example
 * await deleteEmployee.execute(id, { username: 'admin' });
 */
export class DeleteEmployee {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string, actor: AuditActor): Promise<void> {
    const found = await this.employees.softDelete(id, this.clock.now(), actor.username);
    if (!found) throw new EmployeeNotFoundError(id);
  }
}
