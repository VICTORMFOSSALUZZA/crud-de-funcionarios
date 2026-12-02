import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EmployeeData } from '@crud-funcionarios/domain';
import { EmployeeApiService } from './employee-api.service';
import { DEFAULT_LIST_QUERY, EmployeePage } from './employee-list-query';

const data: EmployeeData = {
  name: 'Ana Souza',
  hireDate: '2026-01-10',
  shiftStart: '08:00',
  shiftEnd: '17:30',
  closingPeriod: 'MONTHLY',
};

describe('EmployeeApiService', () => {
  let http: HttpTestingController;
  let service: EmployeeApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(EmployeeApiService);
  });

  afterEach(() => http.verify());

  it('envia POST /api/employees com os dados e devolve o funcionário criado', () => {
    let created: unknown;

    service.register(data).subscribe((employee) => (created = employee));
    const request = http.expectOne('/api/employees');
    request.flush({ ...data, id: 'abc123' });

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(data);
    expect(created).toEqual({ ...data, id: 'abc123' });
  });

  it('propaga o erro HTTP para quem chamou tratar', () => {
    let failure: unknown;

    service.register(data).subscribe({ error: (error: unknown) => (failure = error) });
    http.expectOne('/api/employees').flush({}, { status: 400, statusText: 'Bad Request' });

    expect(failure).toBeDefined();
  });

  it('envia GET /api/employees com página e limite e devolve a página recebida', () => {
    const body: EmployeePage = {
      items: [{ ...data, id: 'a' }],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    };
    let listed: unknown;

    service.list(DEFAULT_LIST_QUERY).subscribe((page) => (listed = page));
    const request = http.expectOne((candidate) => candidate.url === '/api/employees');
    request.flush(body);

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['limit', 'page']);
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('limit')).toBe('10');
    expect(listed).toEqual(body);
  });

  it('envia só os filtros preenchidos, com o nome codificado pelo Angular', () => {
    service
      .list({
        page: 2,
        limit: 10,
        name: 'João & Cia',
        status: 'terminated',
        closingPeriod: 'ANNUAL',
      })
      .subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/employees');
    expect(request.request.params.get('name')).toBe('João & Cia');
    expect(request.request.params.get('status')).toBe('terminated');
    expect(request.request.params.get('closingPeriod')).toBe('ANNUAL');
    expect(request.request.urlWithParams).toContain('name=Jo%C3%A3o%20%26%20Cia');
    request.flush({});
  });

  it('não envia filtro vazio', () => {
    service.list({ ...DEFAULT_LIST_QUERY, name: '' }).subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/employees');
    expect(request.request.params.has('name')).toBe(false);
    request.flush({});
  });

  it('propaga o erro HTTP da listagem', () => {
    let failure: unknown;

    service.list(DEFAULT_LIST_QUERY).subscribe({ error: (error: unknown) => (failure = error) });
    http
      .expectOne((candidate) => candidate.url === '/api/employees')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(failure).toBeDefined();
  });

  it('envia GET /api/employees/:id e devolve o funcionário', () => {
    let found: unknown;

    service.get('abc123').subscribe((employee) => (found = employee));
    const request = http.expectOne('/api/employees/abc123');
    request.flush({ ...data, id: 'abc123' });

    expect(request.request.method).toBe('GET');
    expect(found).toEqual({ ...data, id: 'abc123' });
  });

  it('codifica o id na URL da consulta', () => {
    service.get('a/b?c').subscribe();

    http.expectOne('/api/employees/a%2Fb%3Fc').flush({});
  });

  it('propaga o 404 da consulta para quem chamou tratar', () => {
    let failure: unknown;

    service.get('nao-existe').subscribe({ error: (error: unknown) => (failure = error) });
    http.expectOne('/api/employees/nao-existe').flush({}, { status: 404, statusText: 'Not Found' });

    expect(failure).toMatchObject({ status: 404 });
  });

  it('envia PUT /api/employees/:id com os dados e devolve o funcionário atualizado', () => {
    let updated: unknown;

    service.update('abc123', data).subscribe((employee) => (updated = employee));
    const request = http.expectOne('/api/employees/abc123');
    request.flush({ ...data, id: 'abc123' });

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(data);
    expect(updated).toEqual({ ...data, id: 'abc123' });
  });

  it('propaga o erro HTTP da edição', () => {
    let failure: unknown;

    service.update('abc123', data).subscribe({ error: (error: unknown) => (failure = error) });
    http.expectOne('/api/employees/abc123').flush({}, { status: 400, statusText: 'Bad Request' });

    expect(failure).toMatchObject({ status: 400 });
  });

  it('envia DELETE /api/employees/:id e completa quando a API responde 204', () => {
    let completed = false;

    service.remove('abc123').subscribe({ complete: () => (completed = true) });
    const request = http.expectOne('/api/employees/abc123');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(request.request.method).toBe('DELETE');
    expect(completed).toBe(true);
  });

  it('codifica o id na URL da exclusão', () => {
    service.remove('a/b?c').subscribe();

    http
      .expectOne('/api/employees/a%2Fb%3Fc')
      .flush(null, { status: 204, statusText: 'No Content' });
  });

  it('propaga o erro HTTP da exclusão', () => {
    let failure: unknown;

    service.remove('x').subscribe({ error: (error: unknown) => (failure = error) });
    http.expectOne('/api/employees/x').flush({}, { status: 404, statusText: 'Not Found' });

    expect(failure).toBeDefined();
  });
});
