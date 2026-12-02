import { InjectionToken } from '@angular/core';
import { EmployeeData } from '@crud-funcionarios/domain';

/** O que o modal de confirmação precisa para se apresentar; usado no cadastro, na edição e na exclusão. */
export interface ConfirmationRequest {
  title: string;
  confirmLabel: string;
  data: EmployeeData;
  /** Aviso opcional acima dos dados, por exemplo as consequências de excluir. */
  message?: string;
  /** Destaca o botão de confirmar como ação destrutiva. */
  danger?: boolean;
}

export const CONFIRMATION_REQUEST = new InjectionToken<ConfirmationRequest>('CONFIRMATION_REQUEST');
