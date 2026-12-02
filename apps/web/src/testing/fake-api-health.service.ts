import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { ApiHealthService } from '../app/core/api-health.service';
import { HealthStatus } from '../app/core/health-status';

/** Fake para testes de componente: o teste decide quando e como a "API" responde. */
@Injectable()
export class FakeApiHealthService extends ApiHealthService {
  private readonly responses = new Subject<HealthStatus>();

  override check(): Observable<HealthStatus> {
    return this.responses;
  }

  respondWith(status: HealthStatus): void {
    this.responses.next(status);
    this.responses.complete();
  }

  failWith(error: Error): void {
    this.responses.error(error);
  }
}
