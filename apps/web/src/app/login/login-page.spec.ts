import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FakeAuthService } from '../../testing/fake-auth.service';
import { AuthService } from '../core/auth/auth.service';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let auth: FakeAuthService;
  let fixture: ComponentFixture<LoginPage>;
  let root: HTMLElement;
  let router: Router;

  function type(selector: string, value: string): void {
    const input = root.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`campo ${selector} não encontrado`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(username: string, password: string): Promise<void> {
    type('#username', username);
    type('#password', password);
    root.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  function alertText(): string {
    return root.querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'funcionarios', children: [] }]),
        { provide: AuthService, useClass: FakeAuthService },
      ],
    });
    auth = TestBed.inject(AuthService) as FakeAuthService;
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LoginPage);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('mostra o formulário de entrada com usuário, senha oculta e o botão Entrar', () => {
    expect(root.querySelector('#username')).not.toBeNull();
    expect(root.querySelector('#password')?.getAttribute('type')).toBe('password');
    expect(root.querySelector('button[type="submit"]')?.textContent).toContain('Entrar');
  });

  it('não envia com campos vazios e aponta o que falta', async () => {
    await submit('', '');

    expect(auth.loginCalls).toEqual([]);
    expect(root.querySelectorAll('.is-invalid')).toHaveLength(2);
  });

  it('entra com as credenciais e vai para a listagem', async () => {
    auth.loginSucceeds();

    await submit('admin', 'senha-1234');

    expect(auth.loginCalls).toEqual([{ username: 'admin', password: 'senha-1234' }]);
    expect(router.url).toBe('/funcionarios');
  });

  it('em 401 mostra uma mensagem genérica, sem dizer qual campo errou, e limpa a senha', async () => {
    auth.loginFailsWith(new HttpErrorResponse({ status: 401 }));

    await submit('admin', 'errada');

    expect(alertText()).toBe('Usuário ou senha inválidos.');
    expect(root.querySelector<HTMLInputElement>('#password')?.value).toBe('');
    expect(router.url).toBe('/');
  });

  it('em 429 avisa que há tentativas demais e pede para aguardar', async () => {
    auth.loginFailsWith(new HttpErrorResponse({ status: 429 }));

    await submit('admin', 'errada');

    expect(alertText()).toContain('Muitas tentativas');
  });

  it('em outras falhas mostra que não foi possível entrar agora', async () => {
    auth.loginFailsWith(new HttpErrorResponse({ status: 0 }));

    await submit('admin', 'senha-1234');

    expect(alertText()).toContain('Não foi possível entrar');
  });

  it('bloqueia o botão enquanto a requisição de login está em andamento', async () => {
    await submit('admin', 'senha-1234');

    expect(root.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(true);
  });
});
