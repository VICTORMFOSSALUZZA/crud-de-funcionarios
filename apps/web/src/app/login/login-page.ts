import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbAlert } from '@ng-bootstrap/ng-bootstrap';
import { finalize } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';

const MESSAGES = {
  invalid: 'Usuário ou senha inválidos.',
  tooMany: 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
  failed: 'Não foi possível entrar agora. Tente novamente em instantes.',
} as const;

function messageFor(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  if (status === 401) return MESSAGES.invalid;
  return status === 429 ? MESSAGES.tooMany : MESSAGES.failed;
}

/** Tela de login (`/login`): pede usuário e senha e, ao entrar, abre a listagem de funcionários. */
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, NgbAlert],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly entering = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly attempted = signal(false);

  protected submit(): void {
    this.attempted.set(true);
    if (this.form.invalid || this.entering()) return;
    this.entering.set(true);
    this.failure.set(null);
    const { username, password } = this.form.getRawValue();
    this.auth
      .login(username, password)
      .pipe(finalize(() => this.entering.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/funcionarios'),
        error: (error: unknown) => this.rejectAttempt(error),
      });
  }

  protected showError(field: 'username' | 'password'): boolean {
    return this.attempted() && this.form.controls[field].invalid;
  }

  private rejectAttempt(error: unknown): void {
    this.failure.set(messageFor(error));
    this.form.controls.password.reset('');
    this.attempted.set(false);
  }
}
