import { expect, test } from '@playwright/test';
import { EmployeeFormPage } from '../pages/employee-form-page.js';
import { EmployeeListPage } from '../pages/employee-list-page.js';
import { signInAsDevAdmin, uniqueEmployeeName } from './support.js';

test.describe('cadastro de funcionário', () => {
  test.beforeEach(async ({ page }) => {
    await signInAsDevAdmin(page);
    await new EmployeeListPage(page).startRegistration();
  });

  test('cadastra um funcionário e o encontra na listagem', async ({ page }) => {
    const form = new EmployeeFormPage(page);
    const list = new EmployeeListPage(page);
    const name = uniqueEmployeeName('Teste Ponta');

    await form.fill({
      name,
      hireDate: '2024-01-01',
      terminationDate: '2024-01-10',
      shiftStart: '08:00',
      shiftEnd: '16:30',
      closingPeriod: 'Trimestral',
    });
    await expect(form.calculations()).toContainText('Dias trabalhados: 10');
    await expect(form.calculations()).toContainText('Horas por dia: 8h 30min');

    await form.submit();
    await expect(form.confirmationModal()).toContainText(name);
    await expect(form.confirmationModal()).toContainText('Dias trabalhados');
    await expect(form.confirmationModal()).toContainText('8h 30min');
    await form.confirm();

    await list.expectOpen();
    await list.filterByName(name);
    await expect(list.rowOf(name)).toBeVisible();
  });

  test('barra nome com dígitos e não deixa cadastrar', async ({ page }) => {
    const form = new EmployeeFormPage(page);

    await form.fill({
      name: 'Maria 123',
      hireDate: '2024-01-01',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      closingPeriod: 'Mensal',
    });

    await expect(form.fieldError(/Nome "Maria 123" inválido/)).toBeVisible();
    await expect(form.submitButton()).toBeDisabled();
    await expect(form.confirmationModal()).toHaveCount(0);
  });

  test('barra fim do expediente antes do início', async ({ page }) => {
    const form = new EmployeeFormPage(page);

    await form.fill({
      name: 'Maria Silva',
      hireDate: '2024-01-01',
      shiftStart: '17:00',
      shiftEnd: '08:00',
      closingPeriod: 'Mensal',
    });

    await expect(form.fieldError(/não é posterior à hora de início/)).toBeVisible();
    await expect(form.submitButton()).toBeDisabled();
  });
});
