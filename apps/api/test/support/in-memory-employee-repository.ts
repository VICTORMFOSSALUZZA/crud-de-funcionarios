import type { Employee, EmployeeData } from '@crud-funcionarios/domain';
import type { EmployeeListQuery, EmployeePage } from '../../src/application/employee-list-query.js';
import type { EmployeeAudit } from '../../src/application/audit-actor.js';
import type { EmployeeRepository } from '../../src/application/employee-repository.js';
import { normalizeSearchText } from '../../src/application/normalize-search-text.js';

// Mesma regra de comparação de nomes que a collation do MongoDB aplica na implementação real.
const nameCollator = new Intl.Collator('pt-BR', { sensitivity: 'accent' });

function byHireDateThenNameThenId(first: Employee, second: Employee): number {
  return (
    first.hireDate.localeCompare(second.hireDate) ||
    nameCollator.compare(first.name, second.name) ||
    first.id.localeCompare(second.id)
  );
}

function matchesFilters(employee: Employee, query: EmployeeListQuery): boolean {
  const { name, status, closingPeriod } = query;
  const matchesName =
    name === undefined || normalizeSearchText(employee.name).includes(normalizeSearchText(name));
  const matchesStatus =
    status === undefined || (employee.terminationDate === undefined) === (status === 'active');
  const matchesClosingPeriod =
    closingPeriod === undefined || employee.closingPeriod === closingPeriod;
  return matchesName && matchesStatus && matchesClosingPeriod;
}

/** Fake do repositório: guarda em memória e gera ids sequenciais previsíveis (`emp-1`, `emp-2`...). */
export class InMemoryEmployeeRepository implements EmployeeRepository {
  readonly stored: Employee[] = [];
  /** Instante da exclusão lógica por id; excluídos continuam em `stored`, como no banco. */
  readonly deletions = new Map<string, Date>();
  /** Autoria por id, separada de `stored` para espelhar que a API pública não a expõe. */
  readonly audits = new Map<string, EmployeeAudit>();

  create(data: EmployeeData, createdBy: string): Promise<Employee> {
    const employee: Employee = { ...data, id: `emp-${this.stored.length + 1}` };
    this.stored.push(employee);
    this.audits.set(employee.id, { createdBy, updatedBy: createdBy });
    return Promise.resolve(employee);
  }

  findPage(query: EmployeeListQuery): Promise<EmployeePage> {
    const matching = this.stored
      .filter((employee) => !this.deletions.has(employee.id) && matchesFilters(employee, query))
      .sort(byHireDateThenNameThenId);
    const start = (query.page - 1) * query.limit;
    return Promise.resolve({
      items: matching.slice(start, start + query.limit),
      total: matching.length,
    });
  }

  softDelete(id: string, deletedAt: Date, deletedBy: string): Promise<boolean> {
    const audit = this.audits.get(id);
    if (!audit || this.deletions.has(id)) return Promise.resolve(false);
    this.deletions.set(id, deletedAt);
    this.audits.set(id, { ...audit, deletedBy });
    return Promise.resolve(true);
  }

  findById(id: string): Promise<Employee | undefined> {
    return Promise.resolve(this.stored.find((employee) => this.isActive(employee.id, id)));
  }

  update(id: string, data: EmployeeData, updatedBy: string): Promise<Employee | undefined> {
    const index = this.stored.findIndex((employee) => this.isActive(employee.id, id));
    const audit = this.audits.get(id);
    if (index === -1 || !audit) return Promise.resolve(undefined);
    this.audits.set(id, { ...audit, updatedBy });
    const updated: Employee = { ...data, id };
    this.stored[index] = updated;
    return Promise.resolve(updated);
  }

  private isActive(candidateId: string, wantedId: string): boolean {
    return candidateId === wantedId && !this.deletions.has(candidateId);
  }
}
