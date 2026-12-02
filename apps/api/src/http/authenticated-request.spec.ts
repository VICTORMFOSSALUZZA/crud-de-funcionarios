import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { getAuthenticatedUser } from './authenticated-request.js';

function requestWith(authenticatedUser?: { id: string; username: string }): Request {
  return { method: 'GET', path: '/api/employees', authenticatedUser } as Request;
}

describe('getAuthenticatedUser', () => {
  it('devolve o usuário que o middleware de autenticação deixou na requisição', () => {
    const user = { id: 'user-1', username: 'ana.admin' };

    expect(getAuthenticatedUser(requestWith(user))).toBe(user);
  });

  it('falha citando a rota quando nenhum middleware autenticou a requisição', () => {
    expect(() => getAuthenticatedUser(requestWith())).toThrow(
      'Rota GET /api/employees sem usuário autenticado',
    );
  });
});
