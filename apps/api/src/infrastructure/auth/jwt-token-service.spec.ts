import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { JwtTokenService } from './jwt-token-service.js';

const SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
const user = { id: 'user-1', username: 'admin' };

describe('JwtTokenService', () => {
  it('emite um token que volta como o mesmo usuário', () => {
    const service = new JwtTokenService(SECRET, 3600);

    expect(service.verify(service.issue(user))).toEqual(user);
  });

  it('emite token com validade de 1h quando configurado assim', () => {
    const token = new JwtTokenService(SECRET, 3600).issue(user);

    const { iat, exp } = jwt.decode(token, { json: true }) ?? {};
    expect((exp ?? 0) - (iat ?? 0)).toBe(3600);
  });

  it('recusa token expirado', () => {
    const service = new JwtTokenService(SECRET, -10);

    expect(service.verify(service.issue(user))).toBeUndefined();
  });

  it('recusa token assinado com outro segredo', () => {
    const foreign = new JwtTokenService('outro-segredo-com-mais-de-32-caracteres!', 3600);

    expect(new JwtTokenService(SECRET, 3600).verify(foreign.issue(user))).toBeUndefined();
  });

  it('recusa texto que não é um JWT', () => {
    expect(new JwtTokenService(SECRET, 3600).verify('abc.def.ghi')).toBeUndefined();
  });

  it('recusa token sem assinatura (alg none)', () => {
    const unsigned = jwt.sign({ sub: 'user-1', username: 'admin' }, '', { algorithm: 'none' });

    expect(new JwtTokenService(SECRET, 3600).verify(unsigned)).toBeUndefined();
  });

  it('recusa token válido sem os dados do usuário', () => {
    const incomplete = jwt.sign({ foo: 'bar' }, SECRET);

    expect(new JwtTokenService(SECRET, 3600).verify(incomplete)).toBeUndefined();
  });
});
