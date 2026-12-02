import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Employee, EmployeeData } from '@crud-funcionarios/domain';
import { Observable } from 'rxjs';
import { EmployeeListQuery, EmployeePage } from './employee-list-query';

const FILTER_FIELDS = ['name', 'status', 'closingPeriod'] as const;

function paramsOf(query: EmployeeListQuery): HttpParams {
  let params = new HttpParams().set('page', query.page).set('limit', query.limit);
  for (const field of FILTER_FIELDS) {
    const value = query[field];
    if (value) params = params.set(field, value);
  }
  return params;
}

/** Acesso HTTP aos funcionários; falhas chegam como `HttpErrorResponse`. */
@Injectable({ providedIn: 'root' })
export class EmployeeApiService {
  private readonly http = inject(HttpClient);

  register(data: EmployeeData): Observable<Employee> {
    return this.http.post<Employee>('/api/employees', data);
  }

  list(query: EmployeeListQuery): Observable<EmployeePage> {
    return this.http.get<EmployeePage>('/api/employees', { params: paramsOf(query) });
  }

  get(id: string): Observable<Employee> {
    return this.http.get<Employee>(this.urlOf(id));
  }

  /** O 400 traz os erros por campo. */
  update(id: string, data: EmployeeData): Observable<Employee> {
    return this.http.put<Employee>(this.urlOf(id), data);
  }

  private urlOf(id: string): string {
    return `/api/employees/${encodeURIComponent(id)}`;
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(this.urlOf(id));
  }
}
