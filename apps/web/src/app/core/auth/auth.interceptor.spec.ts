import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth.service';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let auth: FakeAuthService;
  let client: HttpClient;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
        { provide: AuthService, useClass: FakeAuthService },
      ],
    });
    auth = TestBed.inject(AuthService) as FakeAuthService;
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  it('anexa Authorization: Bearer nas chamadas à API quando há sessão', () => {
    auth.signInAs('admin', 'jwt-de-teste');

    client.get('/api/employees').subscribe();

    const request = http.expectOne('/api/employees');
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-de-teste');
  });

  it('não anexa cabeçalho sem sessão', () => {
    client.get('/api/employees').subscribe();

    expect(http.expectOne('/api/employees').request.headers.has('Authorization')).toBe(false);
  });

  it('não manda o token para fora da API nem no próprio login', () => {
    auth.signInAs('admin', 'jwt-de-teste');

    client.get('https://outro-site.exemplo/dados').subscribe();
    client.post('/api/auth/login', {}).subscribe();

    expect(
      http.expectOne('https://outro-site.exemplo/dados').request.headers.has('Authorization'),
    ).toBe(false);
    expect(http.expectOne('/api/auth/login').request.headers.has('Authorization')).toBe(false);
  });

  it('em qualquer 401 encerra a sessão, vai para /login e repassa o erro', async () => {
    auth.signInAs('admin');
    let failure: { status?: number } = {};

    client
      .get('/api/employees')
      .subscribe({ error: (error: unknown) => (failure = error as object) });
    http.expectOne('/api/employees').flush({}, { status: 401, statusText: 'Unauthorized' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(auth.logoutCalls).toBe(1);
    expect(router.url).toBe('/login');
    expect(failure.status).toBe(401);
  });

  it('401 do próprio login (senha errada) não derruba nada: a tela mostra o erro', () => {
    client.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    http.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logoutCalls).toBe(0);
  });

  it('outros erros (500) não encerram a sessão', () => {
    auth.signInAs('admin');

    client.get('/api/employees').subscribe({ error: () => undefined });
    http.expectOne('/api/employees').flush({}, { status: 500, statusText: 'Server Error' });

    expect(auth.logoutCalls).toBe(0);
    expect(auth.isAuthenticated()).toBe(true);
  });
});
