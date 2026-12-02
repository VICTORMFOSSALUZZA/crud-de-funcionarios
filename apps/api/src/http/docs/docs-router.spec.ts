import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, TEST_VERSION } from '../../../test/support/build-test-app.js';
import { buildOpenApiDocument } from './openapi-document.js';

describe('documentação servida em /api/docs', () => {
  it('serve o documento OpenAPI em JSON, sem exigir token', async () => {
    const { app } = buildTestApp(undefined, { realAuthentication: true });

    const response = await request(app).get('/api/docs/openapi.json');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/json/);
    expect(response.body).toEqual(JSON.parse(JSON.stringify(buildOpenApiDocument(TEST_VERSION))));
  });

  it('serve a página do Swagger UI, sem exigir token', async () => {
    const { app } = buildTestApp(undefined, { realAuthentication: true });

    const response = await request(app).get('/api/docs/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.text).toContain('swagger-ui');
  });

  it('aponta a página para o JSON pelo caminho absoluto, que vale atrás do Nginx', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/docs/swagger-ui-init.js');

    expect(response.status).toBe(200);
    expect(response.text).toContain('/api/docs/openapi.json');
  });

  it('redireciona /api/docs para /api/docs/, onde os arquivos da página são encontrados', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/docs');

    expect(response.status).toBe(301);
    expect(response.headers['location']).toBe('/api/docs/');
  });

  it('afrouxa a política de conteúdo só na página de documentação', async () => {
    const { app } = buildTestApp();

    const docs = await request(app).get('/api/docs/');
    const health = await request(app).get('/api/health');

    expect(docs.headers['content-security-policy']).not.toContain('upgrade-insecure-requests');
    expect(docs.headers['content-security-policy']).toContain("script-src 'self'");
    expect(health.headers['content-security-policy']).toContain('upgrade-insecure-requests');
  });
});
