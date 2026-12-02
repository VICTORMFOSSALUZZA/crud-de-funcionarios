import { convertToParamMap } from '@angular/router';
import {
  DEFAULT_LIST_QUERY,
  hasActiveFilters,
  listQueryFromParams,
  listQueryToParams,
} from './employee-list-query';

describe('listQueryFromParams', () => {
  it('usa a primeira página e nenhum filtro quando a URL não tem parâmetros', () => {
    expect(listQueryFromParams(convertToParamMap({}))).toEqual(DEFAULT_LIST_QUERY);
  });

  it('lê página, nome, situação e periodicidade da URL', () => {
    const params = convertToParamMap({
      page: '3',
      name: ' Ana ',
      status: 'terminated',
      closingPeriod: 'ANNUAL',
    });

    expect(listQueryFromParams(params)).toEqual({
      ...DEFAULT_LIST_QUERY,
      page: 3,
      name: 'Ana',
      status: 'terminated',
      closingPeriod: 'ANNUAL',
    });
  });

  it.each(['0', '-1', '1.5', 'abc', ''])('ignora a página %s e volta à primeira', (page) => {
    expect(listQueryFromParams(convertToParamMap({ page })).page).toBe(1);
  });

  it('ignora situação e periodicidade desconhecidas em vez de quebrar a tela', () => {
    const params = convertToParamMap({ status: 'ativo', closingPeriod: 'Mensal', name: '  ' });

    expect(listQueryFromParams(params)).toEqual(DEFAULT_LIST_QUERY);
  });
});

describe('listQueryToParams', () => {
  it('omite o que é padrão, para a URL ficar limpa', () => {
    expect(listQueryToParams(DEFAULT_LIST_QUERY)).toEqual({});
  });

  it('inclui só página acima da primeira e os filtros preenchidos', () => {
    const params = listQueryToParams({
      ...DEFAULT_LIST_QUERY,
      page: 2,
      name: 'Ana',
      status: 'active',
      closingPeriod: 'MONTHLY',
    });

    expect(params).toEqual({ page: 2, name: 'Ana', status: 'active', closingPeriod: 'MONTHLY' });
  });

  it('volta a dar o mesmo resultado quando lida de novo', () => {
    const query = { ...DEFAULT_LIST_QUERY, page: 4, name: 'Zé', status: 'terminated' as const };

    const params = listQueryToParams(query);

    expect(
      listQueryFromParams(convertToParamMap({ ...params, page: String(params['page']) })),
    ).toEqual(query);
  });
});

describe('hasActiveFilters', () => {
  it('é falso sem filtros, mesmo em outra página', () => {
    expect(hasActiveFilters({ ...DEFAULT_LIST_QUERY, page: 5 })).toBe(false);
  });

  it.each([{ name: 'Ana' }, { status: 'active' as const }, { closingPeriod: 'ANNUAL' as const }])(
    'é verdadeiro com %o',
    (filter) => {
      expect(hasActiveFilters({ ...DEFAULT_LIST_QUERY, ...filter })).toBe(true);
    },
  );
});
