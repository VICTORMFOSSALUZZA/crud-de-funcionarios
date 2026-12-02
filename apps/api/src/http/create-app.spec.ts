import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ALLOWED_ORIGIN, buildTestApp, TEST_VERSION } from '../../test/support/build-test-app.js';

describe('GET /api/health', () => {
  it('responde 200 com status e versão', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', version: TEST_VERSION });
  });
});

describe('rota inexistente', () => {
  it('responde 404 em application/problem+json citando o método e o caminho', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/nao-existe');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'Rota GET /api/nao-existe não encontrada',
      instance: '/api/nao-existe',
    });
  });
});

describe('erro inesperado', () => {
  const failingApp = (): ReturnType<typeof buildTestApp> =>
    buildTestApp((router) => {
      router.get('/falha', () => {
        throw new Error('senha do banco: segredo123');
      });
    });

  it('responde 500 genérico sem vazar mensagem nem stack trace', async () => {
    const response = await request(failingApp().app).get('/api/falha');

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body).toMatchObject({ title: 'Internal Server Error', status: 500 });
    expect(JSON.stringify(response.body)).not.toMatch(/segredo123|stack| at /);
  });

  it('registra o erro completo no log com o id da requisição', async () => {
    const { app, logs } = failingApp();

    const response = await request(app).get('/api/falha');

    const entry = logs.entries().find((log) => log.err?.message === 'senha do banco: segredo123');
    expect(entry?.err?.stack).toContain('Error');
    expect(response.body.requestId).toBe(response.headers['x-request-id']);
  });
});

describe('corpo JSON malformado', () => {
  it('responde 400 em problem+json', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"quebrado":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(response.body.detail).toBe('Corpo da requisição não é um JSON válido');
  });
});

describe('id e log por requisição', () => {
  it('gera um id, devolve no cabeçalho e registra a requisição em JSON', async () => {
    const { app, logs } = buildTestApp();

    const response = await request(app).get('/api/health');

    const id = response.headers['x-request-id'];
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    const entry = logs.entries().find((log) => log.res?.statusCode === 200);
    expect(entry).toMatchObject({ req: { id, method: 'GET', url: '/api/health' } });
  });

  it('reaproveita o id enviado pelo cliente', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health').set('X-Request-Id', 'abc-123');

    expect(response.headers['x-request-id']).toBe('abc-123');
  });

  it('descarta um id enviado pelo cliente com formato inválido', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health').set('X-Request-Id', 'id com espaço');

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('segurança', () => {
  it('aplica os cabeçalhos do helmet e esconde x-powered-by', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('libera CORS para a origem configurada', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health').set('Origin', ALLOWED_ORIGIN);

    expect(response.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
  });

  it('não libera CORS para outras origens', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/health').set('Origin', 'http://malicioso.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('dados sensíveis no log', () => {
  it('não grava o cabeçalho Authorization nem cookies', async () => {
    const { app, logs } = buildTestApp();

    await request(app)
      .get('/api/health')
      .set('Authorization', 'Bearer token-secreto')
      .set('Cookie', 'sessao=abc');

    expect(JSON.stringify(logs.entries())).not.toMatch(/token-secreto|sessao=abc/);
  });
});
