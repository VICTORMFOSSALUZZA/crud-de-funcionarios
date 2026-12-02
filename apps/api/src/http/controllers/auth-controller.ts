import type { RequestHandler } from 'express';
import type { LoginCredentials, LoginUser } from '../../application/login-user.js';

/** Corpo sem texto em `username` e `password` vira credencial vazia, que o login recusa como qualquer outra. */
function asCredentials(body: unknown): LoginCredentials {
  const { username, password } = (body ?? {}) as Partial<Record<keyof LoginCredentials, unknown>>;
  return {
    username: typeof username === 'string' ? username : '',
    password: typeof password === 'string' ? password : '',
  };
}

/** Cria o handler de `POST /auth/login`: 200 com `{ token }`; credencial errada vira 401 no handler central. */
export function createLoginController(loginUser: LoginUser): RequestHandler {
  return async (request, response) => {
    const result = await loginUser.execute(asCredentials(request.body));
    response.setHeader('Cache-Control', 'no-store');
    response.json(result);
  };
}
