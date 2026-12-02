import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, TEST_VERSION } from '../../../test/support/build-test-app.js';
import { listRouterOperations } from '../../../test/support/list-router-operations.js';
import { buildOpenApiDocument } from './openapi-document.js';

const HTTP_METHODS = ['get', 'put', 'post', 'delete'] as const;

interface DocumentedOperation {
  label: string;
  path: string;
  method: (typeof HTTP_METHODS)[number];
  isPublic: boolean;
}

function documentedOperations(): DocumentedOperation[] {
  const { paths = {} } = buildOpenApiDocument(TEST_VERSION);
  return Object.entries(paths).flatMap(([path, item]) =>
    HTTP_METHODS.flatMap((method) => {
      const operation = item[method];
      if (!operation) return [];
      const isPublic = operation.security?.length === 0;
      return [{ label: `${method.toUpperCase()} ${path}`, path, method, isPublic }];
    }),
  );
}

describe('contrato entre o documento OpenAPI e as rotas', () => {
  it('documenta exatamente as rotas registradas no router, nem mais nem menos', () => {
    const { apiRouter } = buildTestApp();

    const documented = documentedOperations()
      .map((operation) => operation.label)
      .sort();

    expect(documented).toEqual(listRouterOperations(apiRouter));
  });

  it('o teste enxerga uma rota nova que ninguém documentou', () => {
    const { apiRouter } = buildTestApp((router) => router.get('/esquecida', () => undefined));

    expect(listRouterOperations(apiRouter)).toContain('GET /esquecida');
  });

  it.each(documentedOperations())(
    '$label: exige token se, e somente se, o documento não a marca como pública',
    async ({ path, method, isPublic }) => {
      const { app } = buildTestApp(undefined, { realAuthentication: true });
      const url = `/api${path.replace('{id}', 'qualquer-id')}`;

      const response = await request(app)[method](url);

      expect(response.headers['www-authenticate']).toBe(isPublic ? undefined : 'Bearer');
    },
  );
});
