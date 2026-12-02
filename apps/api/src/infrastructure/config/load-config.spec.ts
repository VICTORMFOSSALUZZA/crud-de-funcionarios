import { describe, expect, it } from 'vitest';
import { ConfigError, loadAdminCredentials, loadConfig } from './load-config.js';

const JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

const validEnv = {
  CORS_ORIGIN: 'http://localhost:4200',
  MONGODB_URI: 'mongodb://localhost:27017/crud_funcionarios',
  JWT_SECRET,
};

describe('loadConfig', () => {
  it('aplica os padrões de PORT, LOG_LEVEL e TRUST_PROXY_HOPS quando só o obrigatório é informado', () => {
    expect(loadConfig(validEnv)).toEqual({
      port: 3000,
      logLevel: 'info',
      corsOrigins: ['http://localhost:4200'],
      mongodbUri: 'mongodb://localhost:27017/crud_funcionarios',
      jwtSecret: JWT_SECRET,
      trustProxyHops: 0,
    });
  });

  it('lê os valores informados no ambiente', () => {
    const config = loadConfig({
      PORT: '8080',
      LOG_LEVEL: 'debug',
      CORS_ORIGIN: 'http://localhost:4200, https://app.exemplo.com',
      MONGODB_URI: 'mongodb+srv://usuario:senha@cluster.exemplo.net/crud',
      JWT_SECRET,
      TRUST_PROXY_HOPS: '1',
    });

    expect(config).toEqual({
      port: 8080,
      logLevel: 'debug',
      corsOrigins: ['http://localhost:4200', 'https://app.exemplo.com'],
      mongodbUri: 'mongodb+srv://usuario:senha@cluster.exemplo.net/crud',
      jwtSecret: JWT_SECRET,
      trustProxyHops: 1,
    });
  });

  it('nomeia JWT_SECRET ausente e o formato esperado', () => {
    const withoutSecret = { ...validEnv, JWT_SECRET: undefined };

    expect(() => loadConfig(withoutSecret)).toThrow(
      'JWT_SECRET ausente; esperado texto com pelo menos 32 caracteres',
    );
  });

  it('recusa JWT_SECRET curto sem ecoar o valor recebido', () => {
    const attempt = (): unknown => loadConfig({ ...validEnv, JWT_SECRET: 'curto-demais' });

    expect(attempt).toThrow('JWT_SECRET inválida; esperado texto com pelo menos 32 caracteres');
    expect(attempt).not.toThrow(/curto-demais/);
  });

  it.each(['-1', 'abc', '1.5'])('recusa TRUST_PROXY_HOPS "%s"', (hops) => {
    expect(() => loadConfig({ ...validEnv, TRUST_PROXY_HOPS: hops })).toThrow(
      `TRUST_PROXY_HOPS inválida: recebido "${hops}"; esperado inteiro maior ou igual a 0`,
    );
  });

  it('nomeia a variável ausente e o formato esperado', () => {
    expect(() => loadConfig({})).toThrow(
      'CORS_ORIGIN ausente; esperado uma ou mais origens separadas por vírgula (ex.: http://localhost:4200)',
    );
  });

  it.each(['abc', '0', '70000', '30.5'])('recusa PORT "%s" citando o valor recebido', (port) => {
    expect(() => loadConfig({ ...validEnv, PORT: port })).toThrow(
      `PORT inválida: recebido "${port}"; esperado inteiro entre 1 e 65535`,
    );
  });

  it('recusa LOG_LEVEL fora da lista', () => {
    expect(() => loadConfig({ ...validEnv, LOG_LEVEL: 'verbose' })).toThrow(
      'LOG_LEVEL inválida: recebido "verbose"; esperado um de fatal, error, warn, info, debug, trace, silent',
    );
  });

  it('nomeia MONGODB_URI ausente e o formato esperado', () => {
    expect(() => loadConfig({ CORS_ORIGIN: 'http://localhost:4200' })).toThrow(
      'MONGODB_URI ausente; esperado URI do MongoDB (ex.: mongodb://localhost:27017/crud_funcionarios)',
    );
  });

  it('recusa MONGODB_URI sem o esquema mongodb sem expor credenciais', () => {
    const attempt = (): unknown =>
      loadConfig({ ...validEnv, MONGODB_URI: 'http://usuario:senha@localhost' });

    expect(attempt).toThrow(
      'MONGODB_URI inválida; esperado URI começando com mongodb:// ou mongodb+srv://',
    );
    expect(attempt).not.toThrow(/senha/);
  });

  it('recusa origem que não é uma URL com protocolo', () => {
    expect(() => loadConfig({ ...validEnv, CORS_ORIGIN: 'localhost:4200' })).toThrow(
      'CORS_ORIGIN inválida: recebido "localhost:4200"',
    );
  });

  it('reporta todos os problemas de uma vez', () => {
    const attempt = (): unknown => loadConfig({ PORT: 'x' });

    expect(attempt).toThrow(ConfigError);
    expect(attempt).toThrow(/PORT inválida[\s\S]*CORS_ORIGIN ausente/);
  });
});

describe('loadAdminCredentials', () => {
  const adminEnv = { ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'senha-do-admin-1' };

  it('lê usuário e senha do administrador', () => {
    expect(loadAdminCredentials(adminEnv)).toEqual({
      username: 'admin',
      password: 'senha-do-admin-1',
    });
  });

  it('nomeia as variáveis ausentes de uma vez', () => {
    expect(() => loadAdminCredentials({})).toThrow(
      /ADMIN_USERNAME ausente[\s\S]*ADMIN_PASSWORD ausente/,
    );
  });

  it('recusa senha curta sem ecoar o valor recebido', () => {
    const attempt = (): unknown => loadAdminCredentials({ ...adminEnv, ADMIN_PASSWORD: 'curta' });

    expect(attempt).toThrow('ADMIN_PASSWORD inválida; esperado texto com pelo menos 8 caracteres');
    expect(attempt).not.toThrow(/curta/);
  });
});
