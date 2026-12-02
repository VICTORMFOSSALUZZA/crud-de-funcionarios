import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth.service';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let auth: FakeAuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'protegida', canActivate: [authGuard], children: [] },
        ]),
        { provide: AuthService, useClass: FakeAuthService },
      ],
    });
    auth = TestBed.inject(AuthService) as FakeAuthService;
    router = TestBed.inject(Router);
  });

  it('deixa entrar quem tem sessão', async () => {
    auth.signInAs('admin');

    await router.navigateByUrl('/protegida');

    expect(router.url).toBe('/protegida');
  });

  it('manda para /login quem não tem sessão', async () => {
    await router.navigateByUrl('/protegida');

    expect(router.url).toBe('/login');
  });
});
