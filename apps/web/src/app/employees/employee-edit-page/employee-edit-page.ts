import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Employee, EmployeeData } from '@crud-funcionarios/domain';
import { NgbAlert } from '@ng-bootstrap/ng-bootstrap';
import { finalize } from 'rxjs';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import { EmployeeForm } from '../employee-form/employee-form';
import { fieldErrorsFrom } from '../field-errors-from-response';

type PageState =
  | { status: 'loading' }
  | { status: 'ready'; employee: Employee }
  | { status: 'missing' }
  | { status: 'failed' };

type Feedback = 'rejected' | 'failed' | null;

function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}

/**
 * Tela de edição: carrega o funcionário da rota, reaproveita o formulário do cadastro já
 * preenchido e só grava depois da confirmação em modal; ao gravar, volta para a listagem.
 */
@Component({
  selector: 'app-employee-edit-page',
  imports: [EmployeeForm, NgbAlert, RouterLink],
  templateUrl: './employee-edit-page.html',
})
export class EmployeeEditPage {
  private readonly api = inject(EmployeeApiService);
  private readonly confirmation = inject(EmployeeConfirmation);
  private readonly router = inject(Router);
  private readonly employeeId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  private readonly form = viewChild<EmployeeForm>('form');

  protected readonly state = signal<PageState>({ status: 'loading' });
  protected readonly saving = signal(false);
  protected readonly feedback = signal<Feedback>(null);

  constructor() {
    this.api.get(this.employeeId).subscribe({
      next: (employee) => this.state.set({ status: 'ready', employee }),
      error: (error: unknown) => this.state.set(this.stateAfterLoadFailure(error)),
    });
  }

  protected async review(data: EmployeeData): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Confirmar alterações',
      confirmLabel: 'Salvar alterações',
      data,
    });
    if (confirmed) this.save(data);
  }

  private save(data: EmployeeData): void {
    this.saving.set(true);
    this.feedback.set(null);
    this.api
      .update(this.employeeId, data)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/funcionarios'),
        error: (error: unknown) => this.showSaveFailure(error),
      });
  }

  private stateAfterLoadFailure(error: unknown): PageState {
    return { status: isNotFound(error) ? 'missing' : 'failed' };
  }

  private showSaveFailure(error: unknown): void {
    if (isNotFound(error)) {
      this.state.set({ status: 'missing' });
      return;
    }
    const fieldErrors = fieldErrorsFrom(error);
    this.feedback.set(fieldErrors.length > 0 ? 'rejected' : 'failed');
    this.form()?.applyServerErrors(fieldErrors);
  }
}
