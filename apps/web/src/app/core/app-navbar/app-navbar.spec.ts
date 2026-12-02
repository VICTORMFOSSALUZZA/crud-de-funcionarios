import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth.service';
import { FakeApiHealthService } from '../../../testing/fake-api-health.service';
import { ApiHealthService } from '../api-health.service';
import { AuthService } from '../auth/auth.service';
import { AppNavbar } from './app-navbar';

describe('AppNavbar', () => {
  let api: FakeApiHealthService;
  let auth: FakeAuthService;
  let fixture: ComponentFixture<AppNavbar>;
  let root: HTMLElement;

  async function statusText(selector: string): Promise<string | null | undefined> {
    await fixture.whenStable();
    return root.querySelector(selector)?.textContent;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        { provide: ApiHealthService, useClass: FakeApiHealthService },
        { provide: AuthService, useClass: FakeAuthService },
      ],
    });
    auth = TestBed.inject(AuthService) as FakeAuthService;
    api = TestBed.inject(ApiHealthService) as FakeApiHealthService;
    fixture = TestBed.createComponent(AppNavbar);
    root = fixture.nativeElement as HTMLElement;
  });

  it('leva a marca e o link Funcionários para a listagem', async () => {
    await fixture.whenStable();

    const hrefs = Array.from(root.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/funcionarios', '/funcionarios']);
    expect(root.textContent).toContain('CRUD de Funcionários');
  });

  it('mostra que está verificando a API enquanto ela não respondeu', async () => {
    expect(await statusText('[data-testid="api-status"]')).toContain('Verificando a API');
  });

  it('mostra a API no ar com a versão', async () => {
    api.respondWith({ status: 'ok', version: '1.2.3' });

    const text = await statusText('.text-bg-success[data-testid="api-status"]');

    expect(text).toContain('API no ar');
    expect(text).toContain('1.2.3');
  });

  it('mostra a API fora do ar quando ela não responde', async () => {
    api.failWith(new Error('sem conexão'));

    expect(await statusText('.text-bg-danger[data-testid="api-status"]')).toContain(
      'API fora do ar',
    );
  });

  it('sem sessão não mostra usuário nem o botão Sair', async () => {
    await fixture.whenStable();

    expect(root.querySelector('[data-testid="current-user"]')).toBeNull();
    expect(root.querySelector('[data-testid="logout"]')).toBeNull();
  });

  it('com sessão mostra o nome do usuário e o botão Sair', async () => {
    auth.signInAs('admin');
    await fixture.whenStable();

    expect(root.querySelector('[data-testid="current-user"]')?.textContent).toContain('admin');
    expect(root.querySelector('[data-testid="logout"]')?.textContent).toContain('Sair');
  });

  it('Sair encerra a sessão e leva para o login', async () => {
    auth.signInAs('admin');
    await fixture.whenStable();

    root.querySelector<HTMLButtonElement>('[data-testid="logout"]')?.click();
    await fixture.whenStable();

    expect(auth.logoutCalls).toBe(1);
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(root.querySelector('[data-testid="current-user"]')).toBeNull();
  });
});
