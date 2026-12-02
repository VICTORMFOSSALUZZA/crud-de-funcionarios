import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, type TestApp } from '../../../test/support/build-test-app.js';

const PROBLEM_JSON = /^application\/problem\+json/;
const validLogin = { username: 'admin', password: 'senha-correta' };

async function buildAppWithAdmin(loginMaxAttempts?: number): Promise<TestApp> {
  const test = buildTestApp(undefined, { realAuthentication: true, loginMaxAttempts });
  const passwordHash = await test.hasher.hash(validLogin.password);
  await test.users.create({ username: validLogin.username, passwordHash });
  return test;
}

describe('POST /api/auth/login', () => {
  it('responde 200 com um token que a API aceita em rota protegida', async () => {
    const { app } = await buildAppWithAdmin();

    const login = await request(app).post('/api/auth/login').send(validLogin);
    const list = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(login.status).toBe(200);
    expect(login.headers['cache-control']).toBe('no-store');
    expect(list.status).toBe(200);
  });

  it.each([
    ['senha errada', { username: 'admin', password: 'errada' }],
    ['usuário inexistente', { username: 'ninguem', password: 'senha-correta' }],
    ['corpo sem campos', {}],
    ['campos que não são texto', { username: { $ne: '' }, password: 123 }],
  ])('responde 401 em problem+json para %s, sempre com a mesma mensagem', async (_case, body) => {
    const { app } = await buildAppWithAdmin();

    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(401);
    expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(response.body).toMatchObject({
      status: 401,
      detail: 'Usuário ou senha inválidos',
      instance: '/api/auth/login',
    });
    expect(JSON.stringify(response.body)).not.toMatch(/ninguem|errada|admin/);
  });

  it('responde 429 em problem+json depois de estourar o limite de tentativas', async () => {
    const { app } = await buildAppWithAdmin(3);
    const attempt = (): request.Test =>
      request(app).post('/api/auth/login').send({ username: 'admin', password: 'errada' });

    for (let i = 0; i < 3; i += 1) expect((await attempt()).status).toBe(401);
    const blocked = await attempt();

    expect(blocked.status).toBe(429);
    expect(blocked.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(blocked.body).toMatchObject({ status: 429, title: 'Too Many Requests' });
  });

  it('não registra a senha nem o token nos logs', async () => {
    const { app, logs } = await buildAppWithAdmin();

    const login = await request(app).post('/api/auth/login').send(validLogin);

    const written = JSON.stringify(logs.entries());
    expect(written).not.toContain(validLogin.password);
    expect(written).not.toContain(login.body.token);
  });
});
