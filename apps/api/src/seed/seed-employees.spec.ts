import type { EmployeeData, EmployeeDraft } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import { EmployeeValidationError, RegisterEmployee } from '../application/register-employee.js';
import { SAMPLE_EMPLOYEES } from './sample-employees.js';
import { SeedEmployees } from './seed-employees.js';

function buildSeed(
  samples: EmployeeDraft[],
  repository = new InMemoryEmployeeRepository(),
): { seed: SeedEmployees; repository: InMemoryEmployeeRepository } {
  const seed = new SeedEmployees(new RegisterEmployee(repository), repository, samples);
  return { seed, repository };
}

const anaData: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2025-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:00',
  closingPeriod: 'MONTHLY',
};
const ana: EmployeeDraft = anaData;

describe('SeedEmployees', () => {
  it('grava cada funcionário de exemplo e informa quantos criou', async () => {
    const { seed, repository } = buildSeed([ana, { ...ana, name: 'Bruno Lima' }]);

    const result = await seed.execute();

    expect(result).toEqual({ created: 2, skipped: 0 });
    expect(repository.stored.map((employee) => employee.name)).toEqual(['Ana Souza', 'Bruno Lima']);
  });

  it('é idempotente: rodar de novo não duplica quem já existe', async () => {
    const { seed, repository } = buildSeed([ana]);
    await seed.execute();

    const secondRun = await seed.execute();

    expect(secondRun).toEqual({ created: 0, skipped: 1 });
    expect(repository.stored).toHaveLength(1);
  });

  it('completa só o que falta quando parte dos exemplos já existe', async () => {
    const { seed, repository } = buildSeed([ana, { ...ana, name: 'Bruno Lima' }]);
    await new RegisterEmployee(repository).execute(
      { ...ana, name: 'Bruno Lima' },
      { username: 'seed' },
    );

    const result = await seed.execute();

    expect(result).toEqual({ created: 1, skipped: 1 });
    expect(repository.stored).toHaveLength(2);
  });

  it('reconhece quem já existe mesmo depois da primeira página de funcionários', async () => {
    const { seed, repository } = buildSeed([ana]);
    for (let index = 0; index < 120; index += 1) {
      await repository.create(
        { ...anaData, name: `Pessoa ${index}`, hireDate: '2024-01-01' },
        'seed',
      );
    }
    await repository.create(anaData, 'seed');

    const result = await seed.execute();

    expect(result).toEqual({ created: 0, skipped: 1 });
  });

  it('passa pela validação do domínio e recusa um exemplo inválido', async () => {
    const { seed } = buildSeed([{ ...ana, name: 'Ana 2' }]);

    await expect(seed.execute()).rejects.toBeInstanceOf(EmployeeValidationError);
  });
});

describe('SAMPLE_EMPLOYEES', () => {
  it('são todos válidos para o domínio', async () => {
    const { seed, repository } = buildSeed(SAMPLE_EMPLOYEES);

    await seed.execute();

    expect(repository.stored).toHaveLength(SAMPLE_EMPLOYEES.length);
  });

  it('cobrem as cinco periodicidades, com ativos e desligados', () => {
    const periods = new Set(SAMPLE_EMPLOYEES.map((employee) => employee.closingPeriod));
    const terminated = SAMPLE_EMPLOYEES.filter((employee) => employee.terminationDate);

    expect(periods.size).toBe(5);
    expect(terminated.length).toBeGreaterThan(0);
    expect(terminated.length).toBeLessThan(SAMPLE_EMPLOYEES.length);
  });

  it('têm nomes com acento e nomes únicos por admissão', () => {
    const keys = SAMPLE_EMPLOYEES.map((employee) => `${employee.name}|${employee.hireDate}`);

    expect(new Set(keys).size).toBe(keys.length);
    expect(SAMPLE_EMPLOYEES.some((employee) => /[À-ÿ]/.test(String(employee.name)))).toBe(true);
  });

  it('registra o ator "seed" como autor dos funcionários de exemplo', async () => {
    const { seed, repository } = buildSeed([ana]);

    await seed.execute();

    expect(repository.audits.get('emp-1')).toEqual({ createdBy: 'seed', updatedBy: 'seed' });
  });
});
