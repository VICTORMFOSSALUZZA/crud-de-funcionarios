import type { Page } from '@playwright/test';

/** Credenciais do administrador criado pelo seed do Compose (valores só de desenvolvimento). */
export const DEV_ADMIN = { username: 'admin', password: 'admin-dev-123' } as const;

/** Tela de login (`/login`). */
export class LoginPage {
  constructor(private readonly page: Page) {}

  async signIn(username: string, password: string): Promise<void> {
    await this.page.goto('/login');
    await this.page.getByLabel('Usuário').fill(username);
    await this.page.getByLabel('Senha').fill(password);
    await this.page.getByRole('button', { name: 'Entrar' }).click();
  }
}
