import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../application/employee-list-query.js';
import { parseEmployeeListQuery } from './parse-employee-list-query.js';

describe('parseEmployeeListQuery', () => {
  it('usa página 1 e limite 10 quando nada é informado', () => {
    expect(parseEmployeeListQuery({})).toEqual({
      ok: true,
      value: { page: DEFAULT_PAGE, limit: DEFAULT_LIMIT },
    });
  });

  it('converte página e limite de texto para número', () => {
    expect(parseEmployeeListQuery({ page: '3', limit: '25' })).toEqual({
      ok: true,
      value: { page: 3, limit: 25 },
    });
  });

  it('aceita o limite máximo', () => {
    const result = parseEmployeeListQuery({ limit: String(MAX_LIMIT) });

    expect(result).toEqual({ ok: true, value: { page: 1, limit: MAX_LIMIT } });
  });

  it('lê nome, situação e periodicidade, tirando os espaços das pontas do nome', () => {
    const result = parseEmployeeListQuery({
      name: '  Ana ',
      status: 'terminated',
      closingPeriod: 'ANNUAL',
    });

    expect(result).toEqual({
      ok: true,
      value: { page: 1, limit: 10, name: 'Ana', status: 'terminated', closingPeriod: 'ANNUAL' },
    });
  });

  it('trata filtros em branco como não informados', () => {
    const result = parseEmployeeListQuery({ name: '  ', status: '', closingPeriod: '', page: '' });

    expect(result).toEqual({ ok: true, value: { page: 1, limit: 10 } });
  });

  it.each([
    ['page', '0', 'Página "0" inválida; esperado inteiro maior ou igual a 1'],
    ['page', '-2', 'Página "-2" inválida; esperado inteiro maior ou igual a 1'],
    ['page', '1.5', 'Página "1.5" inválida; esperado inteiro maior ou igual a 1'],
    ['page', 'abc', 'Página "abc" inválida; esperado inteiro maior ou igual a 1'],
    ['limit', '0', 'Limite "0" inválido; esperado inteiro entre 1 e 50'],
    ['limit', '51', 'Limite "51" inválido; esperado inteiro entre 1 e 50'],
    ['limit', 'muitos', 'Limite "muitos" inválido; esperado inteiro entre 1 e 50'],
    ['status', 'ativo', 'Situação "ativo" inválida; esperado active ou terminated'],
    [
      'closingPeriod',
      'Mensal',
      'Periodicidade "Mensal" inválida; esperado MONTHLY, BIMONTHLY, QUARTERLY, SEMIANNUAL ou ANNUAL',
    ],
  ])('recusa %s com valor %s citando o valor recebido', (field, received, message) => {
    expect(parseEmployeeListQuery({ [field]: received })).toEqual({
      ok: false,
      errors: [{ field, message }],
    });
  });

  it('recusa parâmetro repetido, que chega como lista', () => {
    const result = parseEmployeeListQuery({ status: ['active', 'terminated'] });

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'status',
          message: 'Situação ["active","terminated"] inválida; esperado active ou terminated',
        },
      ],
    });
  });

  it.each(['page', 'limit', 'name'])(
    'recusa %s repetido na URL, em vez de converter a lista para texto',
    (field) => {
      const result = parseEmployeeListQuery({ [field]: ['5'] });

      expect(result).toMatchObject({
        ok: false,
        errors: [{ field, message: expect.stringContaining('["5"]') }],
      });
    },
  );

  it('aceita nome com exatamente 100 caracteres', () => {
    const name = 'a'.repeat(100);

    expect(parseEmployeeListQuery({ name })).toEqual({
      ok: true,
      value: { page: 1, limit: 10, name },
    });
  });

  it('recusa nome acima de 100 caracteres', () => {
    const result = parseEmployeeListQuery({ name: 'a'.repeat(101) });

    expect(result).toMatchObject({
      ok: false,
      errors: [{ field: 'name', message: expect.stringContaining('esperado até 100 caracteres') }],
    });
  });

  it('acumula os erros de todos os parâmetros inválidos', () => {
    const result = parseEmployeeListQuery({ page: 'x', limit: '99', status: 'y' });

    expect(result.ok ? [] : result.errors.map((error) => error.field)).toEqual([
      'page',
      'limit',
      'status',
    ]);
  });
});
