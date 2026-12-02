import type { EmployeeDraft } from '@crud-funcionarios/domain';
import { MAX_LIMIT } from '../application/employee-list-query.js';
import type { AuditActor } from '../application/audit-actor.js';
import type { EmployeeRepository } from '../application/employee-repository.js';
import type { RegisterEmployee } from '../application/register-employee.js';

/** Autor registrado nos funcionários de exemplo, para distinguir de quem usa a API. */
export const SEED_ACTOR: AuditActor = { username: 'seed' };

export interface SeedResult {
  created: number;
  skipped: number;
}

function identityOf(name: unknown, hireDate: unknown): string {
  return `${String(name)}|${String(hireDate)}`;
}

/**
 * Popula a base com funcionários de exemplo passando pelo caso de uso de cadastro, então a
 * validação do domínio vale também aqui. Quem já existe (mesmo nome e data de admissão) é
 * pulado, o que torna o seed seguro de rodar mais de uma vez.
 */
export class SeedEmployees {
  constructor(
    private readonly register: RegisterEmployee,
    private readonly employees: EmployeeRepository,
    private readonly samples: EmployeeDraft[],
  ) {}

  async execute(): Promise<SeedResult> {
    const existing = await this.existingIdentities();
    const result: SeedResult = { created: 0, skipped: 0 };
    for (const sample of this.samples) {
      if (existing.has(identityOf(sample.name, sample.hireDate))) {
        result.skipped += 1;
        continue;
      }
      await this.register.execute(sample, SEED_ACTOR);
      result.created += 1;
    }
    return result;
  }

  private async existingIdentities(): Promise<Set<string>> {
    const identities = new Set<string>();
    for (let page = 1; ; page += 1) {
      const { items, total } = await this.employees.findPage({ page, limit: MAX_LIMIT });
      items.forEach((employee) => identities.add(identityOf(employee.name, employee.hireDate)));
      if (page * MAX_LIMIT >= total) return identities;
    }
  }
}
