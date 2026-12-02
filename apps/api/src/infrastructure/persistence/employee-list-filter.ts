import type { QueryFilter } from 'mongoose';
import type { EmployeeListQuery } from '../../application/employee-list-query.js';
import { normalizeSearchText } from '../../application/normalize-search-text.js';
import type { EmployeeDocument } from './employee-document.js';
import { escapeRegex } from './escape-regex.js';

// `deletedAt: null` também casa documentos em que o campo não existe, então vale para os já gravados.
export const ACTIVE_ONLY = { deletedAt: null } as const;

function nameFilter(name: string | undefined): QueryFilter<EmployeeDocument> {
  if (name === undefined) return {};
  return { nameSearch: { $regex: escapeRegex(normalizeSearchText(name)) } };
}

// Ativo é quem não tem data de demissão; `null` casa também o campo ausente (remoção na edição).
function statusFilter(status: EmployeeListQuery['status']): QueryFilter<EmployeeDocument> {
  if (status === undefined) return {};
  return { terminationDate: status === 'active' ? null : { $ne: null } };
}

/**
 * Filtro do MongoDB para a listagem: sempre só os não excluídos, mais o que a consulta pedir.
 * A entrada do nome é normalizada e escapada, então vale como texto literal.
 */
export function buildListFilter(query: EmployeeListQuery): QueryFilter<EmployeeDocument> {
  return {
    ...ACTIVE_ONLY,
    ...nameFilter(query.name),
    ...statusFilter(query.status),
    ...(query.closingPeriod !== undefined && { closingPeriod: query.closingPeriod }),
  };
}
