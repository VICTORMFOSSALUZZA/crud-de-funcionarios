import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuthService } from '../testing/fake-auth.service';
import { FakeApiHealthService } from '../testing/fake-api-health.service';
import { FakeEmployeeApiService } from '../testing/fake-employee-api.service';
import { ApiHealthService } from './core/api-health.service';
import { AuthService } from './core/auth/auth.service';
import { EmployeeApiService } from './employees/employee-api.service';
import { routes } from './app.routes';

describe('routes', () => {
  let auth: FakeAuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: EmployeeApiService, useClass: FakeEmployeeApiService },
        { provide: ApiHealthService, useClass: FakeApiHealthService },
        { provide: AuthService, useClass: FakeAuthService },
      ],
    });
    auth = TestBed.inject(AuthService) as FakeAuthService;
    auth.signInAs('admin');
  });

  it('redireciona a raiz para a listagem de funcionários', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');

    expect(router.url).toBe('/funcionarios');
  });

  it('mantém o cadastro em /funcionarios/novo', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/funcionarios/novo');

    expect(router.url).toBe('/funcionarios/novo');
  });

  it('abre a edição em /funcionarios/:id/editar', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/funcionarios/abc/editar');

    expect(router.url).toBe('/funcionarios/abc/editar');
  });

  it('abre a tela de login em /login', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/login');

    expect(router.url).toBe('/login');
  });

  it.each(['/funcionarios', '/funcionarios/novo', '/funcionarios/abc/editar'])(
    'sem sessão, %s redireciona para /login',
    async (url) => {
      auth.logout();
      const router = TestBed.inject(Router);

      await router.navigateByUrl(url);

      expect(router.url).toBe('/login');
    },
  );
});
