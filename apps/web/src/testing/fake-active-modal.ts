import { Injectable } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

/** Fake do modal ativo: registra como o componente o encerrou, sem abrir nada na tela. */
@Injectable()
export class FakeActiveModal extends NgbActiveModal {
  readonly closedWith: unknown[] = [];
  dismissCount = 0;

  override close(result?: unknown): void {
    this.closedWith.push(result);
  }

  override dismiss(): void {
    this.dismissCount += 1;
  }
}
