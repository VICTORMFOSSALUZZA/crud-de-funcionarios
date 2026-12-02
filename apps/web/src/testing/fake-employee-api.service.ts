import { Injectable } from '@angular/core';
import { Employee, EmployeeData } from '@crud-funcionarios/domain';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { EmployeeApiService } from '../app/employees/employee-api.service';
import { EmployeeListQuery, EmployeePage } from '../app/employees/employee-list-query';

/** Fake da API de funcionários: registra o que foi enviado e responde como o teste mandar. */
@Injectable()
export class FakeEmployeeApiService extends EmployeeApiService {
  readonly registered: EmployeeData[] = [];
  readonly updated: { id: string; data: EmployeeData }[] = [];
  readonly requestedIds: string[] = [];
  readonly removed: string[] = [];
  /** Consultas recebidas pela listagem, na ordem das chamadas. */
  readonly listQueries: EmployeeListQuery[] = [];
  private outcome: () => Observable<Employee> = () => throwError(() => new Error('sem resposta'));
  // Sem resposta definida a listagem fica pendente, o que permite testar o estado de carregamento.
  private removeOutcome: () => Observable<void> = () => of(undefined);
  private listOutcome: (query: EmployeeListQuery) => Observable<EmployeePage> = () => NEVER;
  // Mesma ideia da listagem: a consulta fica pendente até o teste definir a resposta.
  private getOutcome: () => Observable<Employee> = () => NEVER;
  private updateOutcome: () => Observable<Employee> = () =>
    throwError(() => new Error('sem resposta'));

  override register(data: EmployeeData): Observable<Employee> {
    this.registered.push(data);
    return this.outcome();
  }

  /** Quantas vezes a listagem foi pedida. */
  get listCalls(): number {
    return this.listQueries.length;
  }

  override list(query: EmployeeListQuery): Observable<EmployeePage> {
    this.listQueries.push(query);
    return this.listOutcome(query);
  }

  override get(id: string): Observable<Employee> {
    this.requestedIds.push(id);
    return this.getOutcome();
  }

  override update(id: string, data: EmployeeData): Observable<Employee> {
    this.updated.push({ id, data });
    return this.updateOutcome();
  }

  override remove(id: string): Observable<void> {
    this.removed.push(id);
    return this.removeOutcome();
  }

  succeedWith(created: Employee): void {
    this.outcome = (): Observable<Employee> => of(created);
  }

  failWith(error: unknown): void {
    this.outcome = (): Observable<Employee> => throwError(() => error);
  }

  /** Responde toda listagem com a mesma página. */
  listSucceedsWith(page: EmployeePage): void {
    this.listOutcome = (): Observable<EmployeePage> => of(page);
  }

  /** Responde cada listagem conforme a consulta recebida, como a API faria. */
  listRespondsWith(respond: (query: EmployeeListQuery) => EmployeePage): void {
    this.listOutcome = (query): Observable<EmployeePage> => of(respond(query));
  }

  /** Deixa o teste controlar quando (e se) cada listagem responde, por exemplo com um Subject. */
  listStreamsWith(stream: (query: EmployeeListQuery) => Observable<EmployeePage>): void {
    this.listOutcome = stream;
  }

  listFailsWith(error: unknown): void {
    this.listOutcome = (): Observable<EmployeePage> => throwError(() => error);
  }

  getSucceedsWith(employee: Employee): void {
    this.getOutcome = (): Observable<Employee> => of(employee);
  }

  getFailsWith(error: unknown): void {
    this.getOutcome = (): Observable<Employee> => throwError(() => error);
  }

  updateSucceedsWith(employee: Employee): void {
    this.updateOutcome = (): Observable<Employee> => of(employee);
  }

  updateFailsWith(error: unknown): void {
    this.updateOutcome = (): Observable<Employee> => throwError(() => error);
  }

  removeFailsWith(error: unknown): void {
    this.removeOutcome = (): Observable<void> => throwError(() => error);
  }

  removeSucceeds(): void {
    this.removeOutcome = (): Observable<void> => of(undefined);
  }
}

/**
 * Monta a página que a API devolveria para `items` já recortados; sem `overrides`, é a única
 * página, com tudo o que cabe nela.
 */
export function pageOf(items: Employee[], overrides: Partial<EmployeePage> = {}): EmployeePage {
  const limit = overrides.limit ?? 10;
  const total = overrides.total ?? items.length;
  return { items, page: 1, limit, total, totalPages: Math.ceil(total / limit), ...overrides };
}
