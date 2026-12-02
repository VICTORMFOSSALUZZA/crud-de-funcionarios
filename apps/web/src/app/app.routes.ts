import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { EmployeeCreatePage } from './employees/employee-create-page/employee-create-page';
import { EmployeeEditPage } from './employees/employee-edit-page/employee-edit-page';
import { EmployeeListPage } from './employees/employee-list-page/employee-list-page';
import { LoginPage } from './login/login-page';

export const routes: Routes = [
  { path: '', redirectTo: 'funcionarios', pathMatch: 'full' },
  { path: 'login', component: LoginPage },
  {
    path: 'funcionarios',
    canActivate: [authGuard],
    children: [
      { path: '', component: EmployeeListPage },
      { path: 'novo', component: EmployeeCreatePage },
      { path: ':id/editar', component: EmployeeEditPage },
    ],
  },
];
