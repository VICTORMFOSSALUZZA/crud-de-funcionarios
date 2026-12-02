import { validateEmployee } from '@crud-funcionarios/domain';
import type { Employee, EmployeeDraft, FieldError } from '@crud-funcionarios/domain';
import type { AuditActor } from './audit-actor.js';
import type { EmployeeRepository } from './employee-repository.js';

/** Entrada recusada pelas regras do domínio; carrega a lista de erros por campo. */
export class EmployeeValidationError extends Error {
  constructor(readonly errors: FieldError[]) {
    super(`Funcionário inválido: ${errors.map((error) => error.message).join('; ')}`);
    this.name = 'EmployeeValidationError';
  }
}

/**
 * Caso de uso de cadastro: valida com o domínio e só então grava. A API sempre valida, mesmo
 * que o formulário já tenha validado.
 *
 * @example
 * const created = await new RegisterEmployee(repository).execute({ name: 'Ana', ... }, { username: 'admin' });
 */
export class RegisterEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(draft: EmployeeDraft, actor: AuditActor): Promise<Employee> {
    const result = validateEmployee(draft);
    if (!result.ok) throw new EmployeeValidationError(result.errors);
    return this.employees.create(result.value, actor.username);
  }
}
