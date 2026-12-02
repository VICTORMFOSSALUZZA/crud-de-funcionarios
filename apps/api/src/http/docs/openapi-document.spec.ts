import SwaggerParser from '@apidevtools/swagger-parser';
import { CLOSING_PERIODS } from '@crud-funcionarios/domain';
import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from './openapi-document.js';

const VERSION = '1.2.3';

describe('documento OpenAPI', () => {
  // O parser altera o objeto que recebe (resolve referências), então ele valida uma cópia em JSON.
  function copyOf(document: object): string {
    return JSON.parse(JSON.stringify(document)) as string;
  }

  it('é um OpenAPI 3.1 válido, com todas as referências resolvíveis', async () => {
    const document = buildOpenApiDocument(VERSION);

    await expect(SwaggerParser.validate(copyOf(document))).resolves.toBeDefined();
    expect(document.openapi).toMatch(/^3\.1\./);
  });

  it('o validador de fato recusa um documento com referência quebrada', async () => {
    const broken = { ...buildOpenApiDocument(VERSION), paths: { '/x': { $ref: '#/nao/existe' } } };

    await expect(SwaggerParser.validate(copyOf(broken))).rejects.toThrow();
  });

  it('informa a versão da API recebida e publica a API em /api', () => {
    const document = buildOpenApiDocument(VERSION);

    expect(document.info.version).toBe(VERSION);
    expect(document.servers).toEqual([expect.objectContaining({ url: '/api' })]);
  });

  it('usa como enum de periodicidade exatamente os códigos do domínio', () => {
    const document = buildOpenApiDocument(VERSION);

    expect(document.components?.schemas?.['ClosingPeriod']).toMatchObject({
      enum: [...CLOSING_PERIODS],
    });
  });

  it('declara o esquema Bearer e o aplica só às operações de funcionários', () => {
    const document = buildOpenApiDocument(VERSION);

    expect(document.components?.securitySchemes?.['bearerAuth']).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(document.paths?.['/employees']?.get?.security).toEqual([{ bearerAuth: [] }]);
    expect(document.paths?.['/health']?.get?.security).toEqual([]);
    expect(document.paths?.['/auth/login']?.post?.security).toEqual([]);
  });
});
