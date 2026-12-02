import type { EmployeeListQuery, EmployeePage } from './employee-list-query.js';
import type { EmployeeRepository } from './employee-repository.js';

/**
 * Caso de uso da listagem: uma página de funcionários, do mais antigo para o mais recente pela
 * data de admissão, com os filtros da consulta. Ordenar e paginar é regra do repositório, para
 * continuar acontecendo no banco.
 *
 * @example
 * const { items, total } = await new ListEmployees(repository).execute({ page: 1, limit: 10 });
 */
export class ListEmployees {
  constructor(private readonly employees: EmployeeRepository) {}

  execute(query: EmployeeListQuery): Promise<EmployeePage> {
    return this.employees.findPage(query);
  }
}
