import { expect, type Locator, type Page } from '@playwright/test';

/** Campos preenchidos no formulário; datas em AAAA-MM-DD e horas em HH:mm, como os inputs nativos. */
export interface EmployeeFormValues {
  name: string;
  hireDate: string;
  shiftStart: string;
  shiftEnd: string;
  closingPeriod: string;
  terminationDate?: string;
}

/** Formulário de cadastro (`/funcionarios/novo`) e o modal de confirmação que ele abre. */
export class EmployeeFormPage {
  constructor(private readonly page: Page) {}

  async fill(values: EmployeeFormValues): Promise<void> {
    await this.page.getByLabel('Nome').fill(values.name);
    await this.page.getByLabel('Data de admissão').fill(values.hireDate);
    if (values.terminationDate) {
      await this.page.getByLabel('Data de demissão').fill(values.terminationDate);
    }
    await this.page.getByLabel('Início do expediente').fill(values.shiftStart);
    await this.page.getByLabel('Fim do expediente').fill(values.shiftEnd);
    await this.page
      .getByLabel('Periodicidade de fechamento')
      .selectOption({ label: values.closingPeriod });
  }

  async submit(): Promise<void> {
    await this.page.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  }

  submitButton(): Locator {
    return this.page.getByRole('button', { name: 'Cadastrar', exact: true });
  }

  calculations(): Locator {
    return this.page.getByRole('status');
  }

  /** Mensagem de erro visível de um campo, localizada pelo texto que a regra de domínio produz. */
  fieldError(message: RegExp): Locator {
    return this.page.locator('.invalid-feedback').filter({ hasText: message });
  }

  confirmationModal(): Locator {
    return this.page.getByRole('dialog');
  }

  async confirm(): Promise<void> {
    await this.confirmationModal().getByRole('button', { name: 'Confirmar cadastro' }).click();
    await expect(this.confirmationModal()).toBeHidden();
  }
}
