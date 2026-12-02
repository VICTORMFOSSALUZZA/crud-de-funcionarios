import type { Employee } from '@crud-funcionarios/domain';
import { EmployeeNotFoundError } from './employee-not-found-error.js';
import type { EmployeeRepository } from './employee-repository.js';

/**
 * Caso de uso de consulta de um funcionário pelo `id`.
 *
 * @example
 * const employee = await new GetEmployee(repository).execute('64b7f0c2a1b2c3d4e5f60718');
 */
export class GetEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string): Promise<Employee> {
    const employee = await this.employees.findById(id);
    if (!employee) throw new EmployeeNotFoundError(id);
    return employee;
  }
}
