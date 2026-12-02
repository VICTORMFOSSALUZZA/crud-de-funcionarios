import { Ajv2020 } from 'ajv/dist/2020.js';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildTestApp, type TestApp } from '../../../test/support/build-test-app.js';
import { buildOpenApiDocument } from './openapi-document.js';

const document = buildOpenApiDocument('9.9.9');
const PROBLEM_JSON = /^application\/problem\+json/;
const credentials = { username: 'admin', password: 'senha-correta' };
const maria = {
  name: 'Maria Fernanda Oliveira',
  hireDate: '2024-03-18',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

// Os esquemas do documento são JSON Schema 2020-12; palavras como `example` não são do validador.
const ajv = new Ajv2020({ strict: false, validateFormats: false });
ajv.addSchema({ $id: 'openapi', ...document });

/** Valida um corpo de resposta real contra o esquema publicado no documento. */
function matchesSchema(schemaName: string, body: unknown): boolean {
  const validate = ajv.compile({ $ref: `openapi#/components/schemas/${schemaName}` });
  const valid = validate(body);
  if (!valid) console.error(schemaName, JSON.stringify(validate.errors));
  return valid;
}

/** Lista os status que o documento promete para a operação (ex.: `GET /employees/{id}`). */
function documentedStatuses(method: 'get' | 'post' | 'put' | 'delete', path: string): string[] {
  return Object.keys(document.paths?.[path]?.[method]?.responses ?? {});
}

async function appWithAdmin(loginMaxAttempts?: number): Promise<TestApp> {
  const test = buildTestApp(undefined, { realAuthentication: true, loginMaxAttempts });
  const passwordHash = await test.hasher.hash(credentials.password);
  await test.users.create({ username: credentials.username, passwordHash });
  return test;
}

describe('respostas reais seguem o que o documento promete', () => {
  let test: TestApp;
  let authorization: string;

  beforeAll(async () => {
    test = await appWithAdmin();
    const login = await request(test.app).post('/api/auth/login').send(credentials);
    authorization = `Bearer ${login.body.token}`;
  });

  it('GET /health e POST /auth/login: 200 com o esquema publicado', async () => {
    const health = await request(test.app).get('/api/health');
    const login = await request(test.app).post('/api/auth/login').send(credentials);

    expect(matchesSchema('Health', health.body)).toBe(true);
    expect(matchesSchema('LoginResponse', login.body)).toBe(true);
    expect(documentedStatuses('post', '/auth/login')).toContain(String(login.status));
  });

  it('POST /auth/login com senha errada: 401 problem+json', async () => {
    const response = await request(test.app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'errada' });

    expect(response.status).toBe(401);
    expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(matchesSchema('Problem', response.body)).toBe(true);
  });

  it('POST /employees: 201 com Employee; dados inválidos: 400 com ValidationProblem', async () => {
    const created = await request(test.app)
      .post('/api/employees')
      .set('Authorization', authorization)
      .send(maria);
    const invalid = await request(test.app)
      .post('/api/employees')
      .set('Authorization', authorization)
      .send({ ...maria, name: 'João3', shiftEnd: '07:00' });

    expect(created.status).toBe(201);
    expect(matchesSchema('Employee', created.body)).toBe(true);
    expect(invalid.status).toBe(400);
    expect(invalid.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(matchesSchema('ValidationProblem', invalid.body)).toBe(true);
    expect(invalid.body.errors).toHaveLength(2);
  });

  it('POST /employees com JSON malformado: 400 com Problem simples, sem errors', async () => {
    const response = await request(test.app)
      .post('/api/employees')
      .set('Authorization', authorization)
      .set('Content-Type', 'application/json')
      .send('{ não é json');

    expect(response.status).toBe(400);
    expect(matchesSchema('Problem', response.body)).toBe(true);
    expect(response.body.errors).toBeUndefined();
  });

  it('POST /employees com corpo acima de 100 kB (102400 bytes): 413 problem+json', async () => {
    const response = await request(test.app)
      .post('/api/employees')
      .set('Authorization', authorization)
      .send({ ...maria, name: 'a'.repeat(110_000) });

    expect(response.status).toBe(413);
    expect(documentedStatuses('post', '/employees')).toContain('413');
    expect(matchesSchema('Problem', response.body)).toBe(true);
  });

  it('GET /employees: 200 com EmployeePage; filtros inválidos: 400 com ValidationProblem', async () => {
    const page = await request(test.app)
      .get('/api/employees?limit=1&status=active')
      .set('Authorization', authorization);
    const invalid = await request(test.app)
      .get('/api/employees?limit=500&status=inativo')
      .set('Authorization', authorization);

    expect(page.status).toBe(200);
    expect(matchesSchema('EmployeePage', page.body)).toBe(true);
    expect(page.body.items).toHaveLength(1);
    expect(invalid.status).toBe(400);
    expect(matchesSchema('ValidationProblem', invalid.body)).toBe(true);
    expect(invalid.body.errors.map((error: { field: string }) => error.field)).toEqual([
      'limit',
      'status',
    ]);
  });

  it('GET, PUT e DELETE /employees/{id}: 200, 200 e 204; id inexistente: 404 Problem', async () => {
    const id = test.employees.stored[0]?.id ?? '';
    const url = `/api/employees/${id}`;

    const found = await request(test.app).get(url).set('Authorization', authorization);
    const updated = await request(test.app)
      .put(url)
      .set('Authorization', authorization)
      .send({ ...maria, terminationDate: '2025-09-30' });
    const removed = await request(test.app).delete(url).set('Authorization', authorization);
    const missing = await request(test.app).get(url).set('Authorization', authorization);

    expect([found.status, updated.status, removed.status]).toEqual([200, 200, 204]);
    expect(matchesSchema('Employee', found.body)).toBe(true);
    expect(matchesSchema('Employee', updated.body)).toBe(true);
    expect(removed.text).toBe('');
    expect(missing.status).toBe(404);
    expect(missing.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(matchesSchema('Problem', missing.body)).toBe(true);
  });

  it('rota protegida sem token: 401 problem+json com WWW-Authenticate', async () => {
    const response = await request(test.app).get('/api/employees');

    expect(response.status).toBe(401);
    expect(response.headers['www-authenticate']).toBe('Bearer');
    expect(matchesSchema('Problem', response.body)).toBe(true);
  });
});

describe('limite de tentativas de login', () => {
  it('POST /auth/login além do limite: 429 problem+json', async () => {
    const { app } = await appWithAdmin(1);
    await request(app).post('/api/auth/login').send(credentials);

    const response = await request(app).post('/api/auth/login').send(credentials);

    expect(response.status).toBe(429);
    expect(response.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(matchesSchema('Problem', response.body)).toBe(true);
    expect(documentedStatuses('post', '/auth/login')).toContain('429');
  });
});
