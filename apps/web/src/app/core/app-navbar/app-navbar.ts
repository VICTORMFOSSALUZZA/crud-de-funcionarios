import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, map, of, startWith } from 'rxjs';
import { ApiHealthService } from '../api-health.service';
import { AuthService } from '../auth/auth.service';

interface ApiState {
  status: 'checking' | 'up' | 'down';
  version?: string;
}

/** Barra superior: marca, acesso à listagem e o indicador de estado da API e, com sessão aberta, o usuário e o botão Sair. */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './app-navbar.html',
})
export class AppNavbar {
  private readonly health = inject(ApiHealthService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly username = this.auth.username;

  protected readonly state = toSignal(
    this.health.check().pipe(
      map((health): ApiState => ({ status: 'up', version: health.version })),
      catchError(() => of<ApiState>({ status: 'down' })),
      startWith<ApiState>({ status: 'checking' }),
    ),
    { requireSync: true },
  );

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
