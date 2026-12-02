import { validateEmployee } from '@crud-funcionarios/domain';
import type { Employee, EmployeeDraft } from '@crud-funcionarios/domain';
import type { AuditActor } from './audit-actor.js';
import { EmployeeNotFoundError } from './employee-not-found-error.js';
import type { EmployeeRepository } from './employee-repository.js';
import { EmployeeValidationError } from './register-employee.js';

/**
 * Caso de uso de edição: substitui todos os dados do funcionário, com as mesmas regras do
 * cadastro. A validação vem antes da busca, então dado inválido responde 400 mesmo para um id
 * que não existe.
 *
 * @example
 * await updateEmployee.execute(id, draft, { username: 'admin' });
 */
export class UpdateEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string, draft: EmployeeDraft, actor: AuditActor): Promise<Employee> {
    const result = validateEmployee(draft);
    if (!result.ok) throw new EmployeeValidationError(result.errors);
    const updated = await this.employees.update(id, result.value, actor.username);
    if (!updated) throw new EmployeeNotFoundError(id);
    return updated;
  }
}
