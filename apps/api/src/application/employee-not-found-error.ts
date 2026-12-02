/** Nenhum funcionário ativo tem o `id` pedido (inexistente, malformado ou já excluído). */
export class EmployeeNotFoundError extends Error {
  constructor(readonly id: string) {
    super(`Funcionário "${id}" não encontrado`);
    this.name = 'EmployeeNotFoundError';
  }
}
