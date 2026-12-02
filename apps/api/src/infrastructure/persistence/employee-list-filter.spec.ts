import { describe, expect, it } from 'vitest';
import { buildListFilter } from './employee-list-filter.js';

const firstPage = { page: 1, limit: 10 } as const;

describe('buildListFilter', () => {
  it('sem filtros, restringe só aos não excluídos', () => {
    expect(buildListFilter(firstPage)).toEqual({ deletedAt: null });
  });

  it('normaliza e escapa o nome para o campo de busca', () => {
    const filter = buildListFilter({ ...firstPage, name: 'JOÃO (x)' });

    expect(filter).toEqual({ deletedAt: null, nameSearch: { $regex: String.raw`joao \(x\)` } });
  });

  it('traduz a situação para a presença da data de demissão', () => {
    expect(buildListFilter({ ...firstPage, status: 'active' })).toMatchObject({
      terminationDate: null,
    });
    expect(buildListFilter({ ...firstPage, status: 'terminated' })).toMatchObject({
      terminationDate: { $ne: null },
    });
  });

  it('inclui a periodicidade quando informada', () => {
    expect(buildListFilter({ ...firstPage, closingPeriod: 'ANNUAL' })).toEqual({
      deletedAt: null,
      closingPeriod: 'ANNUAL',
    });
  });
});
