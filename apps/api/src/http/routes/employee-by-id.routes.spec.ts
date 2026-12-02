import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../../test/support/build-test-app.js';

const body = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

async function appWithAna(): Promise<ReturnType<typeof buildTestApp>> {
  const built = buildTestApp();
  await request(built.app).post('/api/employees').send(body);
  return built;
}

describe('GET /api/employees/:id', () => {
  it('responde 200 com o funcionário', async () => {
    const { app } = await appWithAna();

    const response = await request(app).get('/api/employees/emp-1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...body, id: 'emp-1' });
  });

  it('responde 404 em problem+json quando o funcionário não existe', async () => {
    const { app } = await appWithAna();

    const response = await request(app).get('/api/employees/emp-99');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'Funcionário "emp-99" não encontrado',
      instance: '/api/employees/emp-99',
      requestId: response.headers['x-request-id'],
    });
  });
});

describe('PUT /api/employees/:id', () => {
  const changes = { ...body, name: 'Ana Souza Lima', terminationDate: '2026-06-30' };

  it('responde 200 com o funcionário atualizado e grava no repositório', async () => {
    const { app, employees } = await appWithAna();

    const response = await request(app).put('/api/employees/emp-1').send(changes);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...changes, id: 'emp-1' });
    expect(employees.stored).toEqual([{ ...changes, id: 'emp-1' }]);
  });

  it('substitui tudo: campo opcional omitido é removido', async () => {
    const { app } = await appWithAna();
    await request(app).put('/api/employees/emp-1').send(changes);

    const response = await request(app).put('/api/employees/emp-1').send(body);

    expect(response.body).toEqual({ ...body, id: 'emp-1' });
  });

  it('ignora um id enviado no corpo', async () => {
    const { app } = await appWithAna();

    const response = await request(app)
      .put('/api/employees/emp-1')
      .send({ ...changes, id: 'x' });

    expect(response.body.id).toBe('emp-1');
  });

  it('responde 400 com os erros por campo e não altera o funcionário', async () => {
    const { app, employees } = await appWithAna();

    const response = await request(app)
      .put('/api/employees/emp-1')
      .send({ ...body, name: 'Ana 2', shiftEnd: '07:00' });

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body.errors).toEqual([
      expect.objectContaining({ field: 'name' }),
      expect.objectContaining({ field: 'shiftEnd' }),
    ]);
    expect(employees.stored).toEqual([{ ...body, id: 'emp-1' }]);
  });

  it('responde 404 em problem+json quando o funcionário não existe', async () => {
    const { app } = await appWithAna();

    const response = await request(app).put('/api/employees/emp-99').send(changes);

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body.detail).toBe('Funcionário "emp-99" não encontrado');
  });
});
