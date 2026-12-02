import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  buildTestApp,
  TEST_JWT_SECRET,
  type TestApp,
} from '../../../test/support/build-test-app.js';
import { JwtTokenService } from '../../infrastructure/auth/jwt-token-service.js';
import { getAuthenticatedUser } from '../authenticated-request.js';

const PROBLEM_JSON = /^application\/problem\+json/;
const user = { id: 'user-1', username: 'admin' };
const PROTECTED_ROUTES = [
  ['get', '/api/employees'],
  ['post', '/api/employees'],
  ['get', '/api/employees/emp-1'],
  ['put', '/api/employees/emp-1'],
  ['delete', '/api/employees/emp-1'],
  ['get', '/api/employees/rota-que-nao-existe/outra'],
] as const;

function realAuthApp(): TestApp {
  return buildTestApp(undefined, { realAuthentication: true });
}

describe('autenticação das rotas de funcionário', () => {
  it.each(PROTECTED_ROUTES)('%s %s sem token responde 401 em problem+json', async (method, url) => {
    const { app } = realAuthApp();

    const response = await request(app)[method](url);

    expect(response.status).toBe(401);
    expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(response.headers['www-authenticate']).toBe('Bearer');
    expect(response.body).toMatchObject({ status: 401, title: 'Unauthorized', instance: url });
  });

  it('aceita token válido e deixa a requisição seguir', async () => {
    const { app, tokens } = realAuthApp();

    const response = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${tokens.issue(user)}`);

    expect(response.status).toBe(200);
    expect(response.headers['www-authenticate']).toBeUndefined();
  });

  it.each([
    ['esquema diferente de Bearer', 'Basic abc123'],
    ['sem o token depois de Bearer', 'Bearer'],
    ['token malformado', 'Bearer isto-nao-e-um-jwt'],
    [
      'token assinado com outro segredo',
      `Bearer ${jwt.sign({ username: 'x' }, 'outro-segredo', { subject: '1' })}`,
    ],
    ['token expirado', `Bearer ${new JwtTokenService(TEST_JWT_SECRET, -5).issue(user)}`],
  ])('responde 401 para %s', async (_case, header) => {
    const { app } = realAuthApp();

    const response = await request(app).get('/api/employees').set('Authorization', header);

    expect(response.status).toBe(401);
    expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
  });

  it('não repete o token recebido na resposta nem no log', async () => {
    const { app, logs } = realAuthApp();

    const response = await request(app)
      .get('/api/employees')
      .set('Authorization', 'Bearer token-secreto-invalido');

    expect(JSON.stringify(response.body)).not.toContain('token-secreto-invalido');
    expect(JSON.stringify(logs.entries())).not.toContain('token-secreto-invalido');
  });

  it('mantém /api/health público', async () => {
    const { app } = realAuthApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
  });

  it('protege também rotas de funcionário registradas depois (ex.: por outras features)', async () => {
    const { app } = buildTestApp(
      (router) => router.delete('/employees/:id', (_req, res) => res.sendStatus(204)),
      { realAuthentication: true },
    );

    const response = await request(app).delete('/api/employees/emp-1');

    expect(response.status).toBe(401);
  });

  it('expõe o usuário autenticado, tipado, para os controllers', async () => {
    const { app, tokens } = buildTestApp(
      (router) =>
        router.get('/employees/:id/quem-sou-eu', (req, res) => {
          res.json(getAuthenticatedUser(req));
        }),
      { realAuthentication: true },
    );

    const response = await request(app)
      .get('/api/employees/emp-1/quem-sou-eu')
      .set('Authorization', `Bearer ${tokens.issue(user)}`);

    expect(response.body).toEqual(user);
  });
});

describe('buildTestApp com autenticação padrão', () => {
  it('deixa as rotas de funcionário acessíveis sem token', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/employees');

    expect(response.status).toBe(200);
  });
});
