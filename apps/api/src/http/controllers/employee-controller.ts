import type { Employee, EmployeeDraft } from '@crud-funcionarios/domain';
import type { RequestHandler } from 'express';
import type { EmployeeListQuery, EmployeePage } from '../../application/employee-list-query.js';
import { getAuthenticatedUser } from '../authenticated-request.js';
import type { GetEmployee } from '../../application/get-employee.js';
import type { DeleteEmployee } from '../../application/delete-employee.js';
import type { ListEmployees } from '../../application/list-employees.js';
import type { RegisterEmployee } from '../../application/register-employee.js';
import type { UpdateEmployee } from '../../application/update-employee.js';
import { InvalidListQueryError } from '../invalid-list-query-error.js';
import { parseEmployeeListQuery } from '../parse-employee-list-query.js';

/** Corpos que não são um objeto JSON viram um rascunho vazio, que a validação recusa campo a campo. */
function asDraft(body: unknown): EmployeeDraft {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return {};
  return body;
}

export function createRegisterEmployeeController(
  registerEmployee: RegisterEmployee,
): RequestHandler {
  return async (request, response) => {
    const created = await registerEmployee.execute(
      asDraft(request.body),
      getAuthenticatedUser(request),
    );
    response.status(201).json(created);
  };
}

/** Corpo de `GET /employees`: a página mais os dados para a tela montar a paginação. */
interface EmployeeListBody {
  items: Employee[];
  page: number;
  limit: number;
  total: number;
  /** Zero quando nenhum funcionário casa com os filtros. */
  totalPages: number;
}

function presentEmployeeList(result: EmployeePage, query: EmployeeListQuery): EmployeeListBody {
  const { page, limit } = query;
  return {
    items: result.items,
    page,
    limit,
    total: result.total,
    totalPages: Math.ceil(result.total / limit),
  };
}

/** Parâmetros de consulta inválidos viram 400 pelo middleware de erros. */
export function createListEmployeesController(listEmployees: ListEmployees): RequestHandler {
  return async (request, response) => {
    const parsed = parseEmployeeListQuery(request.query);
    if (!parsed.ok) throw new InvalidListQueryError(parsed.errors);
    response.json(presentEmployeeList(await listEmployees.execute(parsed.value), parsed.value));
  };
}

export function createGetEmployeeController(getEmployee: GetEmployee): RequestHandler {
  return async (request, response) => {
    response.json(await getEmployee.execute(String(request.params['id'])));
  };
}

export function createUpdateEmployeeController(updateEmployee: UpdateEmployee): RequestHandler {
  return async (request, response) => {
    const updated = await updateEmployee.execute(
      String(request.params['id']),
      asDraft(request.body),
      getAuthenticatedUser(request),
    );
    response.json(updated);
  };
}

export function createDeleteEmployeeController(deleteEmployee: DeleteEmployee): RequestHandler {
  return async (request, response) => {
    await deleteEmployee.execute(String(request.params['id']), getAuthenticatedUser(request));
    response.status(204).end();
  };
}
