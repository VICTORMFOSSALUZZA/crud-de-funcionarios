import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

const TOKEN_KEY = 'crud-funcionarios.token';
const USERNAME_KEY = 'crud-funcionarios.username';

export interface Session {
  token: string;
  username: string;
}

interface LoginResponse {
  token: string;
}

function readSession(): Session | null {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const username = sessionStorage.getItem(USERNAME_KEY);
  return token && username ? { token, username } : null;
}

/**
 * Sessão do administrador. O token fica só no `sessionStorage`: some ao fechar a aba e não
 * sobrevive entre sessões do navegador. A senha nunca é guardada.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  protected readonly session = signal<Session | null>(readSession());

  readonly username = computed(() => this.session()?.username ?? null);

  token(): string | null {
    return this.session()?.token ?? null;
  }

  isAuthenticated(): boolean {
    return this.session() !== null;
  }

  /** Falhas (401 credencial errada, 429 limite de tentativas) chegam como `HttpErrorResponse`. */
  login(username: string, password: string): Observable<void> {
    return this.http.post<LoginResponse>('/api/auth/login', { username, password }).pipe(
      tap(({ token }) => this.start({ token, username })),
      map(() => undefined),
    );
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USERNAME_KEY);
    this.session.set(null);
  }

  private start(session: Session): void {
    sessionStorage.setItem(TOKEN_KEY, session.token);
    sessionStorage.setItem(USERNAME_KEY, session.username);
    this.session.set(session);
  }
}
