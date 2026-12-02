import { describe, expect, it } from 'vitest';
import { readPackageVersion } from './read-package-version.js';

describe('readPackageVersion', () => {
  it('lê a versão do package.json da API', () => {
    expect(readPackageVersion()).toMatch(/^\d+\.\d+\.\d+/);
  });
});
