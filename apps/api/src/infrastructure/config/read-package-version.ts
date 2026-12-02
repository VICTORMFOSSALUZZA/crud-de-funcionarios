import { readFileSync } from 'node:fs';

// src/ e dist/ têm a mesma profundidade, então o mesmo caminho relativo serve nos dois.
const PACKAGE_JSON = new URL('../../../package.json', import.meta.url);

/** Versão do pacote da API, exposta pelo health check. */
export function readPackageVersion(): string {
  const manifest = JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')) as { version: string };
  return manifest.version;
}
