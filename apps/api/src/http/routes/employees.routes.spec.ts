import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../../test/support/build-test-app.js';
import { TEST_USER } from '../../../test/support/fake-authentication.js';

const validBody = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('POST /api/employees', () => {
  it('responde 201 com o funcionário criado, com id, e grava no repositório', async () => {
    const { app, employees } = buildTestApp();

    const response = await request(app).post('/api/employees').send(validBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ...validBody, id: 'emp-1' });
    expect(employees.stored).toHaveLength(1);
  });

  it('aceita data de demissão no mesmo dia da admissão', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, terminationDate: '2026-01-10' });

    expect(response.status).toBe(201);
    expect(response.body.terminationDate).toBe('2026-01-10');
  });

  it('responde 400 em problem+json com a lista de erros por campo e não grava', async () => {
    const { app, employees } = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, name: 'Ana 2', shiftEnd: '07:00' });

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      title: 'Bad Request',
      status: 400,
      instance: '/api/employees',
      requestId: response.headers['x-request-id'],
    });
    expect(response.body.errors).toEqual([
      expect.objectContaining({ field: 'name', message: expect.stringContaining('"Ana 2"') }),
      expect.objectContaining({ field: 'shiftEnd' }),
    ]);
    expect(employees.stored).toEqual([]);
  });

  it.each([
    ['sem corpo', undefined],
    ['com lista no lugar do objeto', [1, 2]],
  ])('responde 400 por campo obrigatório %s', async (_label, body) => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .set('Content-Type', 'application/json')
      .send(body === undefined ? '' : JSON.stringify(body));

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error: { field: string }) => error.field)).toEqual([
      'name',
      'hireDate',
      'shiftStart',
      'shiftEnd',
      'closingPeriod',
    ]);
  });

  it('ignora campos desconhecidos e um id enviado pelo cliente', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, id: 'forjado', admin: true });

    expect(response.body).toEqual({ ...validBody, id: 'emp-1' });
  });
});

describe('DELETE /api/employees/:id', () => {
  it('responde 204 sem corpo, marca a exclusão e tira o funcionário da listagem', async () => {
    const { app, employees } = buildTestApp();
    await request(app).post('/api/employees').send(validBody);

    const response = await request(app).delete('/api/employees/emp-1');

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(employees.deletions.has('emp-1')).toBe(true);
    expect((await request(app).get('/api/employees')).body.items).toEqual([]);
  });

  it('responde 404 em problem+json para id inexistente', async () => {
    const { app } = buildTestApp();

    const response = await request(app).delete('/api/employees/64b7f0c2a1b2c3d4e5f60718');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: expect.stringContaining('"64b7f0c2a1b2c3d4e5f60718"'),
      instance: '/api/employees/64b7f0c2a1b2c3d4e5f60718',
      requestId: response.headers['x-request-id'],
    });
  });

  it('responde 404 ao excluir de novo um funcionário já excluído', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/employees').send(validBody);
    await request(app).delete('/api/employees/emp-1');

    const response = await request(app).delete('/api/employees/emp-1');

    expect(response.status).toBe(404);
  });

  it('responde 404 para id malformado em vez de 400 ou 500', async () => {
    const { app } = buildTestApp();

    const response = await request(app).delete('/api/employees/nao-e-um-id');

    expect(response.status).toBe(404);
    expect(response.body.detail).toContain('"nao-e-um-id"');
  });

  it('faz consulta e edição do funcionário excluído responderem 404', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/employees').send(validBody);
    await request(app).delete('/api/employees/emp-1');

    const found = await request(app).get('/api/employees/emp-1');
    const edited = await request(app).put('/api/employees/emp-1').send(validBody);

    expect([found.status, edited.status]).toEqual([404, 404]);
  });
});

describe('auditoria das operações em /api/employees', () => {
  it('registra o usuário autenticado ao cadastrar, editar e excluir, sem expô-lo na resposta', async () => {
    const { app, employees } = buildTestApp();

    const created = await request(app).post('/api/employees').send(validBody);
    const updated = await request(app).put('/api/employees/emp-1').send(validBody);
    await request(app).delete('/api/employees/emp-1');

    expect(employees.audits.get('emp-1')).toEqual({
      createdBy: TEST_USER.username,
      updatedBy: TEST_USER.username,
      deletedBy: TEST_USER.username,
    });
    expect(created.body).not.toHaveProperty('createdBy');
    expect(updated.body).not.toHaveProperty('updatedBy');
  });
});
