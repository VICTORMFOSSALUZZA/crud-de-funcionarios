import { expect, type Locator, type Page } from '@playwright/test';

/** Listagem de funcionários (`/funcionarios`). */
export class EmployeeListPage {
  constructor(private readonly page: Page) {}

  async expectOpen(): Promise<void> {
    await expect(this.page).toHaveURL(/\/funcionarios(\?.*)?$/);
    await expect(this.page.getByRole('heading', { name: 'Funcionários' })).toBeVisible();
  }

  async startRegistration(): Promise<void> {
    await this.page.getByRole('link', { name: 'Novo funcionário' }).click();
  }

  /** A listagem é paginada e ordenada por admissão: o filtro por nome evita procurar página a página. */
  async filterByName(name: string): Promise<void> {
    await this.page.getByLabel('Nome').fill(name);
  }

  rowOf(name: string): Locator {
    return this.page.getByRole('row').filter({ hasText: name });
  }
}
