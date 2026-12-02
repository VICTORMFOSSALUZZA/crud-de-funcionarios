import type { EmployeeData } from '@crud-funcionarios/domain';
import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../../test/support/build-test-app.js';

const validBody = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

async function register(app: Express, overrides: Partial<EmployeeData>): Promise<void> {
  await request(app)
    .post('/api/employees')
    .send({ ...validBody, ...overrides });
}

function namesIn(body: { items: { name: string }[] }): string[] {
  return body.items.map((employee) => employee.name);
}

describe('GET /api/employees', () => {
  it('responde 200 com página vazia quando não há funcionários', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/employees');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/json/);
    expect(response.body).toEqual({ items: [], page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  it('responde com os funcionários da admissão mais antiga para a mais recente', async () => {
    const { app } = buildTestApp();
    await register(app, { name: 'Carla', hireDate: '2026-03-01' });
    await register(app, { name: 'Bruno', hireDate: '2024-12-31' });
    await register(app, { name: 'Ana', hireDate: '2025-06-15' });

    const response = await request(app).get('/api/employees');

    expect(response.status).toBe(200);
    expect(namesIn(response.body)).toEqual(['Bruno', 'Ana', 'Carla']);
    expect(response.body).toMatchObject({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('inclui id, demissão e periodicidade de cada funcionário', async () => {
    const { app } = buildTestApp();
    await register(app, { terminationDate: '2026-02-01' });

    const response = await request(app).get('/api/employees');

    expect(response.body.items).toEqual([
      { ...validBody, terminationDate: '2026-02-01', id: 'emp-1' },
    ]);
  });

  describe('paginação', () => {
    async function appWithSevenEmployees(): Promise<Express> {
      const { app } = buildTestApp();
      for (let day = 1; day <= 7; day += 1) {
        await register(app, { name: `Pessoa ${'abcdefg'[day - 1]}`, hireDate: `2025-01-0${day}` });
      }
      return app;
    }

    it('devolve a página pedida com total e número de páginas', async () => {
      const app = await appWithSevenEmployees();

      const response = await request(app).get('/api/employees?page=2&limit=3');

      expect(namesIn(response.body)).toEqual(['Pessoa d', 'Pessoa e', 'Pessoa f']);
      expect(response.body).toMatchObject({ page: 2, limit: 3, total: 7, totalPages: 3 });
    });

    it('devolve a última página parcial', async () => {
      const app = await appWithSevenEmployees();

      const response = await request(app).get('/api/employees?page=3&limit=3');

      expect(namesIn(response.body)).toEqual(['Pessoa g']);
    });

    it('responde 200 com itens vazios para uma página além do fim', async () => {
      const app = await appWithSevenEmployees();

      const response = await request(app).get('/api/employees?page=9&limit=3');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], page: 9, limit: 3, total: 7, totalPages: 3 });
    });

    it('conta uma única página quando os resultados cabem exatamente no limite', async () => {
      const app = await appWithSevenEmployees();

      const response = await request(app).get('/api/employees?limit=7');

      expect(response.body).toMatchObject({ total: 7, totalPages: 1 });
    });
  });

  describe('filtros', () => {
    async function appWithMixedEmployees(): Promise<Express> {
      const { app } = buildTestApp();
      await register(app, { name: 'José Álvares', hireDate: '2025-01-01' });
      await register(app, {
        name: 'Joana Alves',
        hireDate: '2025-02-01',
        terminationDate: '2025-08-01',
        closingPeriod: 'ANNUAL',
      });
      await register(app, { name: 'Marcos Lima', hireDate: '2025-03-01', closingPeriod: 'ANNUAL' });
      return app;
    }

    it('filtra por nome sem diferenciar maiúsculas nem acentos', async () => {
      const app = await appWithMixedEmployees();

      const response = await request(app).get('/api/employees?name=JOSE');

      expect(namesIn(response.body)).toEqual(['José Álvares']);
    });

    it('decodifica o nome com acento enviado na URL', async () => {
      const app = await appWithMixedEmployees();

      const response = await request(app).get(`/api/employees?name=${encodeURIComponent('Álvar')}`);

      expect(namesIn(response.body)).toEqual(['José Álvares']);
    });

    it('trata o nome como texto literal, sem interpretar expressão regular', async () => {
      const app = await appWithMixedEmployees();

      const response = await request(app).get(`/api/employees?name=${encodeURIComponent('.*')}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(0);
    });

    it('filtra por situação', async () => {
      const app = await appWithMixedEmployees();

      const active = await request(app).get('/api/employees?status=active');
      const terminated = await request(app).get('/api/employees?status=terminated');

      expect(namesIn(active.body)).toEqual(['José Álvares', 'Marcos Lima']);
      expect(namesIn(terminated.body)).toEqual(['Joana Alves']);
    });

    it('combina filtros e informa o total só dos que casam', async () => {
      const app = await appWithMixedEmployees();

      const response = await request(app).get(
        '/api/employees?closingPeriod=ANNUAL&status=active&name=marcos&limit=1',
      );

      expect(namesIn(response.body)).toEqual(['Marcos Lima']);
      expect(response.body).toMatchObject({ total: 1, totalPages: 1, limit: 1 });
    });

    it('não lista funcionários excluídos, nem os conta no total', async () => {
      const app = await appWithMixedEmployees();
      await request(app).delete('/api/employees/emp-1');

      const response = await request(app).get('/api/employees');

      expect(namesIn(response.body)).toEqual(['Joana Alves', 'Marcos Lima']);
      expect(response.body.total).toBe(2);
    });
  });

  describe('parâmetros inválidos', () => {
    it.each([
      ['page=0', 'page', '"0"'],
      ['limit=51', 'limit', '"51"'],
      ['limit=abc', 'limit', '"abc"'],
      ['status=ativo', 'status', '"ativo"'],
      ['closingPeriod=Mensal', 'closingPeriod', '"Mensal"'],
    ])('responde 400 em problem+json para %s', async (query, field, received) => {
      const { app } = buildTestApp();

      const response = await request(app).get(`/api/employees?${query}`);

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
      expect(response.body).toMatchObject({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        instance: '/api/employees',
        requestId: response.headers['x-request-id'],
      });
      expect(response.body.errors).toEqual([{ field, message: expect.stringContaining(received) }]);
    });

    it('lista todos os parâmetros inválidos de uma vez', async () => {
      const { app } = buildTestApp();

      const response = await request(app).get('/api/employees?page=-1&status=x');

      expect(response.body.errors.map((error: { field: string }) => error.field)).toEqual([
        'page',
        'status',
      ]);
    });
  });
});
