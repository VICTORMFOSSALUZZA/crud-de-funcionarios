import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiHealthService } from './api-health.service';

describe('ApiHealthService', () => {
  let http: HttpTestingController;
  let service: ApiHealthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ApiHealthService);
  });

  afterEach(() => http.verify());

  it('consulta GET /api/health e devolve o status da API', () => {
    let received: unknown;

    service.check().subscribe((status) => (received = status));
    const request = http.expectOne('/api/health');
    request.flush({ status: 'ok', version: '1.0.0' });

    expect(request.request.method).toBe('GET');
    expect(received).toEqual({ status: 'ok', version: '1.0.0' });
  });

  it('propaga o erro quando a API não responde', () => {
    let failure: unknown;

    service.check().subscribe({ error: (error: unknown) => (failure = error) });
    http.expectOne('/api/health').error(new ProgressEvent('error'));

    expect(failure).toBeDefined();
  });
});
