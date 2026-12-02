import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Employee } from '@crud-funcionarios/domain';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { FakeEmployeeApiService, pageOf } from '../../../testing/fake-employee-api.service';
import { FakeEmployeeConfirmation } from '../../../testing/fake-employee-confirmation';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import { DEFAULT_LIST_QUERY } from '../employee-list-query';
import { EmployeeListPage } from './employee-list-page';

const base: Omit<Employee, 'id' | 'name' | 'closingPeriod'> = {
  hireDate: '2026-01-05',
  shiftStart: '08:00',
  shiftEnd: '17:00',
};
const active: Employee = { ...base, id: 'a', name: 'Ana Conceição', closingPeriod: 'QUARTERLY' };
const terminated: Employee = {
  ...base,
  id: 'b',
  name: 'Bruno Álvares',
  closingPeriod: 'SEMIANNUAL',
  hireDate: '2025-11-30',
  terminationDate: '2026-02-09',
};

describe('EmployeeListPage', () => {
  let fixture: ComponentFixture<EmployeeListPage>;
  let root: HTMLElement;
  let api: FakeEmployeeApiService;
  let confirmation: FakeEmployeeConfirmation;
  let router: Router;

  async function render(queryParams: Record<string, string> = {}): Promise<void> {
    await router.navigate(['/'], { queryParams });
    fixture = TestBed.createComponent(EmployeeListPage);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function cells(row: number): string[] {
    const tr = root.querySelectorAll('tbody tr')[row];
    return Array.from(tr?.querySelectorAll('td') ?? [])
      .slice(0, 5)
      .map((td) => td.textContent?.trim() ?? '');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EmployeeApiService, useClass: FakeEmployeeApiService },
        { provide: EmployeeConfirmation, useClass: FakeEmployeeConfirmation },
      ],
    });
    api = TestBed.inject(EmployeeApiService) as FakeEmployeeApiService;
    confirmation = TestBed.inject(EmployeeConfirmation) as FakeEmployeeConfirmation;
    router = TestBed.inject(Router);
  });

  it('mostra o carregamento enquanto a API não respondeu', async () => {
    await render();

    expect(root.querySelector('[role="status"]')?.textContent).toContain('Carregando');
    expect(root.querySelector('table')).toBeNull();
  });

  it('lista nome, datas formatadas, periodicidade em português e situação, na ordem recebida', async () => {
    api.listSucceedsWith(pageOf([terminated, active]));

    await render();

    expect(cells(0)).toEqual([
      'Bruno Álvares',
      '30/11/2025',
      '09/02/2026',
      'Semestral',
      'Desligado',
    ]);
    expect(cells(1)).toEqual(['Ana Conceição', '05/01/2026', '—', 'Trimestral', 'Ativo']);
    expect(root.querySelector('[role="status"]')).toBeNull();
  });

  it('marca a situação com etiqueta de cor diferente para ativo e desligado', async () => {
    api.listSucceedsWith(pageOf([active, terminated]));

    await render();

    const badges = root.querySelectorAll('tbody .badge');
    expect(badges[0]?.classList).toContain('text-bg-success');
    expect(badges[1]?.classList).toContain('text-bg-secondary');
  });

  it('leva o editar para a tela de edição do funcionário, com rótulo acessível', async () => {
    api.listSucceedsWith(pageOf([active, terminated]));

    await render();

    const edit = root.querySelector<HTMLAnchorElement>('a[aria-label="Editar Ana Conceição"]');
    const other = root.querySelector<HTMLAnchorElement>('a[aria-label="Editar Bruno Álvares"]');
    expect(edit?.getAttribute('href')).toBe('/funcionarios/a/editar');
    expect(other?.getAttribute('href')).toBe('/funcionarios/b/editar');
  });

  it('mostra mensagem amigável e esconde a tabela quando não há funcionários', async () => {
    api.listSucceedsWith(pageOf([]));

    await render();

    expect(root.textContent).toContain('Nenhum funcionário cadastrado');
    expect(root.querySelector('table')).toBeNull();
  });

  it('mostra alerta de erro quando a API falha', async () => {
    api.listFailsWith(new HttpErrorResponse({ status: 500 }));

    await render();

    expect(root.querySelector('.alert-danger')?.textContent).toContain('Não foi possível carregar');
    expect(root.querySelector('table')).toBeNull();
  });

  it('oferece o botão Novo funcionário apontando para o cadastro', async () => {
    api.listSucceedsWith(pageOf([]));

    await render();

    const link = root.querySelector<HTMLAnchorElement>('a.btn-primary');
    expect(link?.textContent).toContain('Novo funcionário');
    expect(link?.getAttribute('href')).toBe('/funcionarios/novo');
  });

  describe('total e paginação', () => {
    it('mostra o total de funcionários, no plural e no singular', async () => {
      api.listSucceedsWith(pageOf([active, terminated], { total: 25 }));
      await render();
      expect(root.querySelector('[data-testid="total"]')?.textContent?.trim()).toBe(
        '25 funcionários',
      );

      api.listSucceedsWith(pageOf([active]));
      await render();
      expect(root.querySelector('[data-testid="total"]')?.textContent?.trim()).toBe(
        '1 funcionário',
      );
    });

    it('não mostra a paginação quando tudo cabe numa página', async () => {
      api.listSucceedsWith(pageOf([active, terminated]));

      await render();

      expect(root.querySelector('ngb-pagination')).toBeNull();
    });

    it('mostra a paginação do Bootstrap com a página atual quando há mais de uma', async () => {
      api.listSucceedsWith(pageOf([active], { total: 25, limit: 10 }));

      await render();

      const links = Array.from(root.querySelectorAll('ngb-pagination .page-link')).map((link) =>
        link.textContent?.trim(),
      );
      expect(links).toEqual(expect.arrayContaining(['Anterior', '1', '2', '3', 'Próxima']));
      expect(root.querySelector('ngb-pagination .active')?.textContent).toContain('1');
    });

    it('pede a página escolhida e guarda a página na URL', async () => {
      api.listSucceedsWith(pageOf([active], { total: 25 }));
      await render();

      const second = Array.from(root.querySelectorAll<HTMLElement>('ngb-pagination .page-link'));
      second.find((link) => link.textContent?.trim() === '2')?.click();
      await fixture.whenStable();

      expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, page: 2 });
      expect(router.url).toBe('/?page=2');
    });

    it('abre direto na página que está na URL', async () => {
      api.listSucceedsWith(pageOf([active], { total: 25, page: 3 }));

      await render({ page: '3' });

      expect(api.listQueries).toEqual([{ ...DEFAULT_LIST_QUERY, page: 3 }]);
      expect(root.querySelector('ngb-pagination .active')?.textContent).toContain('3');
    });
  });

  describe('filtros', () => {
    function control<Element extends HTMLElement>(id: string): Element {
      return root.querySelector<Element>(`#${id}`) as Element;
    }

    async function choose(id: string, value: string): Promise<void> {
      const select = control<HTMLSelectElement>(id);
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    }

    beforeEach(() => {
      api.listSucceedsWith(pageOf([active, terminated], { total: 25 }));
    });

    it('oferece situação com Todos, Ativo e Desligado', async () => {
      await render();

      const options = Array.from(control<HTMLSelectElement>('filter-status').options);
      expect(options.map((option) => [option.value, option.textContent?.trim()])).toEqual([
        ['', 'Todos'],
        ['active', 'Ativo'],
        ['terminated', 'Desligado'],
      ]);
    });

    it('oferece as cinco periodicidades com rótulos em português', async () => {
      await render();

      const options = Array.from(control<HTMLSelectElement>('filter-closing-period').options);
      expect(options.map((option) => option.textContent?.trim())).toEqual([
        'Todas',
        'Mensal',
        'Bimestral',
        'Trimestral',
        'Semestral',
        'Anual',
      ]);
    });

    it('filtra pela situação, volta à primeira página e guarda o filtro na URL', async () => {
      await render({ page: '2' });

      await choose('filter-status', 'terminated');

      expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, status: 'terminated' });
      expect(router.url).toBe('/?status=terminated');
    });

    it('filtra pela periodicidade', async () => {
      await render();

      await choose('filter-closing-period', 'ANNUAL');

      expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, closingPeriod: 'ANNUAL' });
      expect(router.url).toBe('/?closingPeriod=ANNUAL');
    });

    it('abre com os controles já preenchidos pelos filtros da URL', async () => {
      await render({ name: 'ana', status: 'active', closingPeriod: 'MONTHLY' });

      expect(control<HTMLInputElement>('filter-name').value).toBe('ana');
      expect(control<HTMLSelectElement>('filter-status').value).toBe('active');
      expect(control<HTMLSelectElement>('filter-closing-period').value).toBe('MONTHLY');
      expect(api.listQueries[0]).toEqual({
        ...DEFAULT_LIST_QUERY,
        name: 'ana',
        status: 'active',
        closingPeriod: 'MONTHLY',
      });
    });

    it('acompanha a URL quando o filtro muda por fora, como no botão voltar', async () => {
      await render({ name: 'ana' });

      await router.navigate(['/'], { queryParams: { name: 'bruno', status: 'terminated' } });
      await fixture.whenStable();

      expect(control<HTMLInputElement>('filter-name').value).toBe('bruno');
      expect(control<HTMLSelectElement>('filter-status').value).toBe('terminated');
      expect(api.listQueries.at(-1)).toMatchObject({ name: 'bruno', status: 'terminated' });
    });

    describe('nome', () => {
      async function type(text: string): Promise<void> {
        const input = control<HTMLInputElement>('filter-name');
        input.value = text;
        input.dispatchEvent(new Event('input'));
      }

      beforeEach(async () => {
        await render({ page: '2' });
        vi.useFakeTimers();
      });

      afterEach(() => vi.useRealTimers());

      it('só consulta depois de uma pausa na digitação', async () => {
        const callsBefore = api.listCalls;

        await type('an');
        await vi.advanceTimersByTimeAsync(200);
        expect(api.listCalls).toBe(callsBefore);

        await vi.advanceTimersByTimeAsync(150);
        expect(api.listCalls).toBe(callsBefore + 1);
      });

      it('agrupa várias teclas numa consulta só, com o último texto, e volta à página 1', async () => {
        const callsBefore = api.listCalls;

        await type('a');
        await vi.advanceTimersByTimeAsync(100);
        await type('an');
        await vi.advanceTimersByTimeAsync(100);
        await type('  ana ');
        await vi.advanceTimersByTimeAsync(400);

        expect(api.listCalls).toBe(callsBefore + 1);
        expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, name: 'ana' });
        expect(router.url).toBe('/?name=ana');
      });

      it('não consulta de novo quando o texto digitado acaba igual ao anterior', async () => {
        await type('ana');
        await vi.advanceTimersByTimeAsync(400);
        const callsBefore = api.listCalls;

        await type('ana ');
        await vi.advanceTimersByTimeAsync(400);

        expect(api.listCalls).toBe(callsBefore);
      });
    });

    describe('Limpar filtros', () => {
      function clearButton(): HTMLButtonElement | null {
        return (
          Array.from(root.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Limpar filtros',
          ) ?? null
        );
      }

      it('fica desabilitado enquanto não há filtros', async () => {
        await render({ page: '2' });

        expect(clearButton()?.disabled).toBe(true);
      });

      it('remove todos os filtros e a página, e consulta de novo', async () => {
        await render({ page: '2', name: 'ana', status: 'active', closingPeriod: 'ANNUAL' });
        expect(clearButton()?.disabled).toBe(false);

        clearButton()?.click();
        await fixture.whenStable();

        expect(api.listQueries.at(-1)).toEqual(DEFAULT_LIST_QUERY);
        expect(router.url).toBe('/');
        expect(control<HTMLInputElement>('filter-name').value).toBe('');
        expect(control<HTMLSelectElement>('filter-status').value).toBe('');
      });
    });
  });

  describe('estado vazio', () => {
    it('diz que não há cadastro quando a lista vazia não tem filtros', async () => {
      api.listSucceedsWith(pageOf([]));

      await render();

      expect(root.textContent).toContain('Nenhum funcionário cadastrado ainda');
      expect(root.textContent).not.toContain('Nenhum resultado');
    });

    it('diz que nenhum resultado casa com os filtros quando há filtro aplicado', async () => {
      api.listSucceedsWith(pageOf([]));

      await render({ status: 'terminated' });

      expect(root.textContent).toContain('Nenhum resultado para os filtros informados');
      expect(root.textContent).not.toContain('Nenhum funcionário cadastrado');
      expect(root.querySelector('[data-testid="total"]')).toBeNull();
    });
  });

  describe('exclusão', () => {
    function removeButton(name: string): HTMLButtonElement {
      const selector = `button[aria-label="Excluir ${name}"]`;
      return root.querySelector<HTMLButtonElement>(selector) as HTMLButtonElement;
    }

    async function clickRemove(name: string): Promise<void> {
      removeButton(name).click();
      await fixture.whenStable();
    }

    beforeEach(async () => {
      api.listSucceedsWith(pageOf([terminated, active]));
      await render();
    });

    it('habilita o botão excluir, com rótulo acessível que cita o funcionário', () => {
      expect(removeButton('Ana Conceição').disabled).toBe(false);
    });

    it('pede confirmação com o funcionário identificado e não exclui antes de confirmar', async () => {
      confirmation.answer = false;

      await clickRemove('Ana Conceição');

      expect(confirmation.requests).toHaveLength(1);
      expect(confirmation.requests[0]).toMatchObject({
        title: 'Excluir funcionário',
        confirmLabel: 'Excluir',
        danger: true,
        data: { name: 'Ana Conceição', hireDate: '2026-01-05' },
      });
      expect(api.removed).toEqual([]);
      expect(api.listCalls).toBe(1);
      expect(root.querySelectorAll('tbody tr')).toHaveLength(2);
    });

    it('exclui pelo id, recarrega a listagem e a linha some depois de confirmar', async () => {
      api.listSucceedsWith(pageOf([terminated]));

      await clickRemove('Ana Conceição');

      expect(api.removed).toEqual(['a']);
      expect(api.listCalls).toBe(2);
      expect(root.querySelectorAll('tbody tr')).toHaveLength(1);
      expect(root.textContent).not.toContain('Ana Conceição');
    });

    it('mostra alerta de erro e mantém a linha quando a exclusão falha', async () => {
      api.removeFailsWith(new HttpErrorResponse({ status: 500 }));

      await clickRemove('Ana Conceição');

      expect(root.querySelector('.alert-danger')?.textContent).toContain(
        'Não foi possível excluir',
      );
      expect(root.querySelectorAll('tbody tr')).toHaveLength(2);
      expect(api.listCalls).toBe(1);
    });

    it('limpa o alerta de erro na exclusão seguinte', async () => {
      api.removeFailsWith(new HttpErrorResponse({ status: 500 }));
      await clickRemove('Ana Conceição');
      api.removeSucceeds();

      await clickRemove('Ana Conceição');

      expect(root.querySelector('.alert-danger')).toBeNull();
    });
  });

  describe('exclusão da última linha de uma página', () => {
    // 11 funcionários, limite 10: a página 2 tem só a Ana; sem ela, resta uma única página.
    it('carrega a página anterior em vez de mostrar uma página vazia', async () => {
      const remaining = { total: 11 };
      api.listRespondsWith((query) =>
        query.page === 2 && remaining.total === 10
          ? pageOf([], { total: 10, page: 2 })
          : pageOf([query.page === 2 ? active : terminated], {
              total: remaining.total,
              page: query.page,
            }),
      );
      await render({ page: '2' });
      remaining.total = 10;

      root.querySelector<HTMLButtonElement>('button[aria-label="Excluir Ana Conceição"]')?.click();
      await fixture.whenStable();

      expect(api.removed).toEqual(['a']);
      expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, page: 1 });
      expect(router.url).toBe('/');
      expect(root.querySelectorAll('tbody tr')).toHaveLength(1);
    });
  });

  describe('página além do fim', () => {
    const lastPageIsThird = (query: { page: number }): ReturnType<typeof pageOf> =>
      query.page === 5
        ? pageOf([], { total: 25, page: 5 })
        : pageOf([active], { total: 25, page: query.page });

    it('vai para a última página que existe, não para a anterior à pedida', async () => {
      api.listRespondsWith(lastPageIsThird);

      await render({ page: '5' });

      expect(api.listQueries.at(-1)).toEqual({ ...DEFAULT_LIST_QUERY, page: 3 });
      expect(router.url).toBe('/?page=3');
    });

    it('troca a entrada do histórico em vez de empilhar a página vazia', async () => {
      api.listRespondsWith(lastPageIsThird);
      const navigate = vi.spyOn(router, 'navigate');

      await render({ page: '5' });

      expect(navigate).toHaveBeenLastCalledWith(
        [],
        expect.objectContaining({ replaceUrl: true, queryParams: { page: 3 } }),
      );
    });

    it('mostra o estado vazio, sem redirecionar, quando nada casa com os filtros', async () => {
      api.listSucceedsWith(pageOf([], { page: 2 }));

      await render({ page: '2', status: 'terminated' });

      expect(api.listCalls).toBe(1);
      expect(router.url).toBe('/?page=2&status=terminated');
      expect(root.textContent).toContain('Nenhum resultado para os filtros informados');
    });
  });

  describe('respostas fora de ordem', () => {
    it('descarta a resposta da consulta antiga quando já há uma mais nova', async () => {
      const older = new Subject<ReturnType<typeof pageOf>>();
      const newer = new Subject<ReturnType<typeof pageOf>>();
      api.listStreamsWith((query) => (query.status ? newer : older));
      await render();

      await router.navigate(['/'], { queryParams: { status: 'active' } });
      newer.next(pageOf([active]));
      older.next(pageOf([terminated]));
      await fixture.whenStable();

      expect(cells(0)[0]).toBe('Ana Conceição');
      expect(root.querySelectorAll('tbody tr')).toHaveLength(1);
    });
  });
});
