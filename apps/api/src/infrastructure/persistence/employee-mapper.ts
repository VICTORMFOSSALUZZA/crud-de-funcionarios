import type { Employee } from '@crud-funcionarios/domain';
import type { StoredEmployee } from './employee-document.js';

/**
 * Converte o documento do MongoDB na entidade do domínio: `_id` vira `id` e os campos de
 * auditoria da persistência não vazam para fora do repositório.
 */
export function toEmployee(stored: StoredEmployee): Employee {
  return {
    id: stored._id.toString(),
    name: stored.name,
    hireDate: stored.hireDate,
    ...(stored.terminationDate !== undefined && { terminationDate: stored.terminationDate }),
    shiftStart: stored.shiftStart,
    shiftEnd: stored.shiftEnd,
    closingPeriod: stored.closingPeriod,
  };
}
