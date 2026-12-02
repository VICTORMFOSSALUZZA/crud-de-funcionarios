import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const API_PREFIX = '/api/';
const LOGIN_URL = '/api/auth/login';

/**
 * Anexa o token às chamadas da API e, ao receber 401 (token expirado, inválido ou revogado),
 * encerra a sessão e leva para o login. O 401 do próprio login (senha errada) fica de fora:
 * quem trata é a tela de login.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const isProtectedCall = request.url.startsWith(API_PREFIX) && request.url !== LOGIN_URL;
  const outgoing =
    token && isProtectedCall
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;
  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (isProtectedCall && error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout();
        void router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};
