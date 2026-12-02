import { Injectable } from '@angular/core';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { AuthService } from '../app/core/auth/auth.service';

/**
 * Fake da sessão para testes de componente, guarda e rotas: não usa HTTP nem `sessionStorage`.
 * `signInAs` abre a sessão direto; `login` responde como o teste definir.
 */
@Injectable()
export class FakeAuthService extends AuthService {
  readonly loginCalls: { username: string; password: string }[] = [];
  logoutCalls = 0;
  // Sem resposta definida o login fica pendente, o que permite testar o estado "entrando".
  private loginOutcome: () => Observable<void> = () => NEVER;

  override login(username: string, password: string): Observable<void> {
    this.loginCalls.push({ username, password });
    return this.loginOutcome();
  }

  override logout(): void {
    this.logoutCalls += 1;
    this.session.set(null);
  }

  signInAs(username: string, token = 'token-de-teste'): void {
    this.session.set({ token, username });
  }

  loginSucceeds(): void {
    this.loginOutcome = (): Observable<void> => of(undefined);
  }

  loginFailsWith(error: unknown): void {
    this.loginOutcome = (): Observable<void> => throwError(() => error);
  }
}
