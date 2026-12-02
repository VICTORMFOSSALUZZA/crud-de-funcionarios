import type { EmployeeData } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/support/in-memory-employee-repository.js';
import type { EmployeeListQuery } from './employee-list-query.js';
import { ListEmployees } from './list-employees.js';

function employeeData(
  name: string,
  hireDate: string,
  extra: Partial<EmployeeData> = {},
): EmployeeData {
  return {
    name,
    hireDate,
    shiftStart: '08:00',
    shiftEnd: '17:00',
    closingPeriod: 'MONTHLY',
    ...extra,
  };
}

const firstPage: EmployeeListQuery = { page: 1, limit: 10 };

function namesOf(items: { name: string }[]): string[] {
  return items.map((employee) => employee.name);
}

describe('ListEmployees', () => {
  it('devolve página vazia quando não há funcionários', async () => {
    const page = await new ListEmployees(new InMemoryEmployeeRepository()).execute(firstPage);

    expect(page).toEqual({ items: [], total: 0 });
  });

  it('ordena pela data de admissão, da mais antiga para a mais recente', async () => {
    const repository = new InMemoryEmployeeRepository();
    await repository.create(employeeData('Carla', '2026-03-01'), 'ana.admin');
    await repository.create(employeeData('Bruno', '2024-12-31'), 'ana.admin');
    await repository.create(employeeData('Ana', '2025-06-15'), 'ana.admin');

    const { items } = await new ListEmployees(repository).execute(firstPage);

    expect(items.map((employee) => employee.hireDate)).toEqual([
      '2024-12-31',
      '2025-06-15',
      '2026-03-01',
    ]);
  });

  it('desempata admissões no mesmo dia pelo nome, ignorando acentos e maiúsculas', async () => {
    const repository = new InMemoryEmployeeRepository();
    await repository.create(employeeData('Éder Lima', '2025-01-10'), 'ana.admin');
    await repository.create(employeeData('Eduardo Reis', '2025-01-10'), 'ana.admin');
    await repository.create(employeeData('ana Costa', '2025-01-10'), 'ana.admin');

    const { items } = await new ListEmployees(repository).execute(firstPage);

    expect(namesOf(items)).toEqual(['ana Costa', 'Éder Lima', 'Eduardo Reis']);
  });

  it('não inclui funcionários excluídos, nem no total', async () => {
    const repository = new InMemoryEmployeeRepository();
    const kept = await repository.create(employeeData('Ana', '2025-06-15'), 'ana.admin');
    const removed = await repository.create(employeeData('Bruno', '2024-12-31'), 'ana.admin');
    await repository.softDelete(removed.id, new Date(), 'ana.admin');

    expect(await new ListEmployees(repository).execute(firstPage)).toEqual({
      items: [kept],
      total: 1,
    });
  });

  describe('paginação', () => {
    async function repositoryWithFiveEmployees(): Promise<InMemoryEmployeeRepository> {
      const repository = new InMemoryEmployeeRepository();
      for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Dani', 'Elis'].entries()) {
        await repository.create(employeeData(name, `2025-01-0${index + 1}`), 'ana.admin');
      }
      return repository;
    }

    it('corta a página pelo limite e informa o total de todas as páginas', async () => {
      const listEmployees = new ListEmployees(await repositoryWithFiveEmployees());

      const page = await listEmployees.execute({ page: 1, limit: 2 });

      expect(namesOf(page.items)).toEqual(['Ana', 'Bia']);
      expect(page.total).toBe(5);
    });

    it('mantém a ordem entre páginas, sem repetir nem pular ninguém', async () => {
      const listEmployees = new ListEmployees(await repositoryWithFiveEmployees());

      const pages = [1, 2, 3].map((page) => listEmployees.execute({ page, limit: 2 }));

      const names = (await Promise.all(pages)).flatMap((page) => namesOf(page.items));
      expect(names).toEqual(['Ana', 'Bia', 'Caio', 'Dani', 'Elis']);
    });

    it('devolve a última página parcial', async () => {
      const listEmployees = new ListEmployees(await repositoryWithFiveEmployees());

      const page = await listEmployees.execute({ page: 3, limit: 2 });

      expect(namesOf(page.items)).toEqual(['Elis']);
    });

    it('devolve itens vazios, mas o total, para uma página além do fim', async () => {
      const listEmployees = new ListEmployees(await repositoryWithFiveEmployees());

      expect(await listEmployees.execute({ page: 4, limit: 2 })).toEqual({ items: [], total: 5 });
    });
  });

  describe('filtros', () => {
    async function repositoryWithMixedEmployees(): Promise<InMemoryEmployeeRepository> {
      const repository = new InMemoryEmployeeRepository();
      await repository.create(employeeData('José Álvares', '2025-01-01'), 'ana.admin');
      const terminated = { terminationDate: '2025-08-01', closingPeriod: 'ANNUAL' } as const;
      await repository.create(employeeData('Joana Alves', '2025-02-01', terminated), 'ana.admin');
      await repository.create(
        employeeData('Marcos Lima', '2025-03-01', { closingPeriod: 'ANNUAL' }),
        'ana.admin',
      );
      await repository.create(employeeData('Joaquim 100%', '2025-04-01'), 'ana.admin');
      return repository;
    }

    it('filtra o nome por trecho, sem diferenciar maiúsculas nem acentos', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({ ...firstPage, name: 'JOSE' });

      expect(namesOf(page.items)).toEqual(['José Álvares']);
    });

    it('acha nomes sem acento com uma busca acentuada', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({ ...firstPage, name: 'álves' });

      expect(namesOf(page.items)).toEqual(['Joana Alves']);
    });

    it('trata caracteres especiais do filtro como texto literal', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const regexLike = await listEmployees.execute({ ...firstPage, name: '.*' });
      const percent = await listEmployees.execute({ ...firstPage, name: '100%' });

      expect(namesOf(regexLike.items)).toEqual([]);
      expect(namesOf(percent.items)).toEqual(['Joaquim 100%']);
    });

    it('filtra ativos como os sem data de demissão', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({ ...firstPage, status: 'active' });

      expect(namesOf(page.items)).toEqual(['José Álvares', 'Marcos Lima', 'Joaquim 100%']);
    });

    it('filtra desligados como os com data de demissão', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({ ...firstPage, status: 'terminated' });

      expect(namesOf(page.items)).toEqual(['Joana Alves']);
    });

    it('filtra pela periodicidade de fechamento', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({ ...firstPage, closingPeriod: 'ANNUAL' });

      expect(namesOf(page.items)).toEqual(['Joana Alves', 'Marcos Lima']);
    });

    it('combina filtros e paginação, com o total só dos que casam', async () => {
      const listEmployees = new ListEmployees(await repositoryWithMixedEmployees());

      const page = await listEmployees.execute({
        page: 2,
        limit: 1,
        name: 'jo',
        status: 'active',
        closingPeriod: 'MONTHLY',
      });

      expect(page.total).toBe(2);
      expect(namesOf(page.items)).toEqual(['Joaquim 100%']);
    });
  });
});
