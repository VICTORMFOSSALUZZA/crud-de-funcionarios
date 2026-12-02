import type { Page } from '@playwright/test';
import { DEV_ADMIN, LoginPage } from '../pages/login-page.js';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Nome único por execução. Nomes não aceitam dígitos, então o carimbo de tempo vira letras. */
export function uniqueEmployeeName(prefix: string): string {
  const suffix = [...String(Date.now())].map((digit) => LETTERS[Number(digit)]).join('');
  return `${prefix} ${suffix.charAt(0).toUpperCase()}${suffix.slice(1)}`;
}

/** Entra com o administrador do seed e espera a listagem abrir. */
export async function signInAsDevAdmin(page: Page): Promise<void> {
  await new LoginPage(page).signIn(DEV_ADMIN.username, DEV_ADMIN.password);
  await page.waitForURL(/\/funcionarios(\?.*)?$/);
}
