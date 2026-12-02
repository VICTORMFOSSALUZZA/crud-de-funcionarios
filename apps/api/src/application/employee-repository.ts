import type { Employee, EmployeeData } from '@crud-funcionarios/domain';
import type { EmployeeListQuery, EmployeePage } from './employee-list-query.js';

/** Porta de persistência de funcionários; o MongoDB fica na implementação em `infrastructure/`. */
export interface EmployeeRepository {
  /** `createdBy` é também o primeiro `updatedBy`. */
  create(data: EmployeeData, createdBy: string): Promise<Employee>;

  /**
   * Página dos funcionários não excluídos que casam com os filtros, mais o total geral.
   * Ordena por admissão, nome (sem acento nem caixa) e `id`, para a ordem ser estável entre páginas.
   * O filtro de nome é por trecho e a entrada vale como texto literal. Ativo é quem não tem demissão.
   */
  findPage(query: EmployeeListQuery): Promise<EmployeePage>;

  /** `undefined` se não existe, se o `id` for malformado ou se o funcionário foi excluído. */
  findById(id: string): Promise<Employee | undefined>;

  /**
   * Substitui os dados de um funcionário ativo (`undefined` como em `findById`). Campos opcionais
   * ausentes em `data` são removidos do registro; `createdBy` não muda.
   */
  update(id: string, data: EmployeeData, updatedBy: string): Promise<Employee | undefined>;

  /** Exclusão lógica; `false` se o id não existe, é malformado ou já estava excluído. */
  softDelete(id: string, deletedAt: Date, deletedBy: string): Promise<boolean>;
}
