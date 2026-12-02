import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  CLOSING_PERIODS,
  Employee,
  closingPeriodLabel,
  formatCalendarDate,
} from '@crud-funcionarios/domain';
import {
  NgbAlert,
  NgbPagination,
  NgbPaginationNext,
  NgbPaginationPrevious,
} from '@ng-bootstrap/ng-bootstrap';
import { Subject, Subscription, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import {
  DEFAULT_LIST_QUERY,
  EMPLOYEE_STATUSES,
  EmployeeListQuery,
  EmployeePage,
  hasActiveFilters,
  listQueryFromParams,
  listQueryToParams,
} from '../employee-list-query';

type ListState =
  { status: 'loading' } | { status: 'loaded'; page: EmployeePage } | { status: 'failed' };

const EMPTY_DATE_MARK = '—';
const NAME_DEBOUNCE_MS = 300;

const STATUS_LABELS: Readonly<Record<(typeof EMPLOYEE_STATUSES)[number], string>> = {
  active: 'Ativo',
  terminated: 'Desligado',
};

/**
 * Tela de listagem: carregamento, erro, estado vazio, tabela com a situação de cada funcionário,
 * filtros, paginação e exclusão. A consulta (página e filtros) vive na URL, então recarregar a
 * página e o botão voltar reproduzem a mesma listagem.
 */
@Component({
  selector: 'app-employee-list-page',
  imports: [NgbAlert, NgbPagination, NgbPaginationNext, NgbPaginationPrevious, RouterLink],
  templateUrl: './employee-list-page.html',
})
export class EmployeeListPage {
  private readonly api = inject(EmployeeApiService);
  private readonly confirmation = inject(EmployeeConfirmation);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly nameTyped = new Subject<string>();
  private pending?: Subscription;
  // Último nome que a própria tela mandou para a URL; distingue digitação de navegação externa.
  private submittedName = '';

  protected readonly state = signal<ListState>({ status: 'loading' });
  protected readonly removalFailed = signal(false);
  protected readonly query = signal<EmployeeListQuery>(DEFAULT_LIST_QUERY);
  protected readonly nameDraft = signal('');
  protected readonly filtersActive = computed(() => hasActiveFilters(this.query()));

  protected readonly employees = computed((): Employee[] => {
    const current = this.state();
    return current.status === 'loaded' ? current.page.items : [];
  });

  protected readonly page = computed((): EmployeePage | undefined => {
    const current = this.state();
    return current.status === 'loaded' ? current.page : undefined;
  });

  protected readonly periodLabel = closingPeriodLabel;
  protected readonly closingPeriods = CLOSING_PERIODS;
  protected readonly statuses = EMPLOYEE_STATUSES;
  protected readonly statusLabels = STATUS_LABELS;

  constructor() {
    this.route.queryParamMap
      .pipe(map(listQueryFromParams), takeUntilDestroyed())
      .subscribe((query) => this.applyUrlQuery(query));
    this.nameTyped
      .pipe(debounceTime(NAME_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((name) => this.submitName(name));
    inject(DestroyRef).onDestroy(() => this.pending?.unsubscribe());
  }

  protected dateOrMark(date: string | undefined): string {
    return date ? formatCalendarDate(date) : EMPTY_DATE_MARK;
  }

  protected onNameInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.nameDraft.set(text);
    this.nameTyped.next(text.trim());
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const status = EMPLOYEE_STATUSES.find((candidate) => candidate === value);
    this.navigate({ ...this.withoutPage(), status });
  }

  protected onClosingPeriodChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const closingPeriod = CLOSING_PERIODS.find((candidate) => candidate === value);
    this.navigate({ ...this.withoutPage(), closingPeriod });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.query(), page });
  }

  protected clearFilters(): void {
    this.navigate(DEFAULT_LIST_QUERY);
  }

  protected async confirmRemoval(employee: Employee): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Excluir funcionário',
      confirmLabel: 'Excluir',
      message: 'Esta ação tira o funcionário da listagem. Confirma a exclusão?',
      danger: true,
      data: employee,
    });
    if (confirmed) this.remove(employee);
  }

  private remove(employee: Employee): void {
    this.removalFailed.set(false);
    this.api.remove(employee.id).subscribe({
      next: () => this.load(),
      error: () => this.removalFailed.set(true),
    });
  }

  private withoutPage(): EmployeeListQuery {
    return { ...this.query(), page: DEFAULT_LIST_QUERY.page };
  }

  private submitName(name: string): void {
    this.submittedName = name;
    this.navigate({ ...this.withoutPage(), name: name || undefined });
  }

  private navigate(query: EmployeeListQuery, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: listQueryToParams(query),
      replaceUrl,
    });
  }

  private applyUrlQuery(query: EmployeeListQuery): void {
    this.query.set(query);
    if ((query.name ?? '') !== this.submittedName) {
      this.submittedName = query.name ?? '';
      this.nameDraft.set(this.submittedName);
    }
    this.load();
  }

  private load(): void {
    this.pending?.unsubscribe();
    this.pending = this.api.list(this.query()).subscribe({
      next: (page) => this.showPage(page),
      error: () => this.state.set({ status: 'failed' }),
    });
  }

  // Página além do fim (ex.: a última linha dela foi excluída): vai para a última que existe.
  private showPage(page: EmployeePage): void {
    if (page.items.length === 0 && page.total > 0 && page.page > 1) {
      this.navigate({ ...this.query(), page: page.totalPages }, true);
      return;
    }
    this.state.set({ status: 'loaded', page });
  }
}
