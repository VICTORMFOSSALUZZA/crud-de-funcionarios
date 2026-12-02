import { Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EmployeeData } from '@crud-funcionarios/domain';
import { NgbAlert } from '@ng-bootstrap/ng-bootstrap';
import { finalize } from 'rxjs';
import { EmployeeApiService } from '../employee-api.service';
import { EmployeeConfirmation } from '../employee-confirmation/employee-confirmation.service';
import { EmployeeForm } from '../employee-form/employee-form';
import { fieldErrorsFrom } from '../field-errors-from-response';

type Feedback = 'rejected' | 'failed' | null;

/** Tela de cadastro: formulário, confirmação em modal e gravação pela API; ao gravar, volta para a listagem. */
@Component({
  selector: 'app-employee-create-page',
  imports: [EmployeeForm, NgbAlert, RouterLink],
  templateUrl: './employee-create-page.html',
})
export class EmployeeCreatePage {
  private readonly api = inject(EmployeeApiService);
  private readonly confirmation = inject(EmployeeConfirmation);
  private readonly router = inject(Router);
  private readonly form = viewChild.required<EmployeeForm>('form');

  protected readonly saving = signal(false);
  protected readonly feedback = signal<Feedback>(null);

  protected async review(data: EmployeeData): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Confirmar cadastro',
      confirmLabel: 'Confirmar cadastro',
      data,
    });
    if (confirmed) this.save(data);
  }

  private save(data: EmployeeData): void {
    this.saving.set(true);
    this.feedback.set(null);
    this.api
      .register(data)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/funcionarios'),
        error: (error: unknown) => this.showFailure(error),
      });
  }

  private showFailure(error: unknown): void {
    const fieldErrors = fieldErrorsFrom(error);
    this.feedback.set(fieldErrors.length > 0 ? 'rejected' : 'failed');
    this.form().applyServerErrors(fieldErrors);
  }
}
