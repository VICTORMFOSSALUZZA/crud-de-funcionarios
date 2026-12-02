import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let http: HttpTestingController;

  function createService(): AuthService {
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('começa sem sessão', () => {
    const service = createService();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.username()).toBeNull();
  });

  it('envia as credenciais por POST /api/auth/login e guarda token e usuário', () => {
    const service = createService();

    service.login('admin', 'senha-1234').subscribe();
    const request = http.expectOne('/api/auth/login');
    request.flush({ token: 'jwt-de-teste' });

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'admin', password: 'senha-1234' });
    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe('jwt-de-teste');
    expect(service.username()).toBe('admin');
  });

  it('guarda o token no sessionStorage e nunca no localStorage', () => {
    const service = createService();

    service.login('admin', 'senha-1234').subscribe();
    http.expectOne('/api/auth/login').flush({ token: 'jwt-de-teste' });

    expect(Object.values(sessionStorage)).toContain('jwt-de-teste');
    expect(localStorage.length).toBe(0);
  });

  it('não guarda a senha em lugar nenhum', () => {
    const service = createService();

    service.login('admin', 'senha-1234').subscribe();
    http.expectOne('/api/auth/login').flush({ token: 'jwt-de-teste' });

    expect(JSON.stringify({ ...sessionStorage })).not.toContain('senha-1234');
  });

  it('propaga a falha do login e continua sem sessão', () => {
    const service = createService();
    let failure: { status?: number } = {};

    service
      .login('admin', 'errada')
      .subscribe({ error: (error: unknown) => (failure = error as object) });
    http.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(failure.status).toBe(401);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('retoma a sessão guardada no sessionStorage (recarregar a página)', () => {
    createService();
    TestBed.inject(AuthService).login('admin', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ token: 'jwt-de-teste' });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);

    const reloaded = createService();

    expect(reloaded.token()).toBe('jwt-de-teste');
    expect(reloaded.username()).toBe('admin');
  });

  it('logout apaga token e usuário', () => {
    const service = createService();
    service.login('admin', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ token: 'jwt-de-teste' });

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.username()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });
});
