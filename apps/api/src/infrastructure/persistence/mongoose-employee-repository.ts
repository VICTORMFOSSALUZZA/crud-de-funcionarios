import type { Employee, EmployeeData } from '@crud-funcionarios/domain';
import type { AnyBulkWriteOperation, Connection, Model } from 'mongoose';
import type { EmployeeListQuery, EmployeePage } from '../../application/employee-list-query.js';
import type { EmployeeRepository } from '../../application/employee-repository.js';
import { normalizeSearchText } from '../../application/normalize-search-text.js';
import { employeeSchema, type EmployeeDocument, type StoredEmployee } from './employee-document.js';
import { ACTIVE_ONLY, buildListFilter } from './employee-list-filter.js';
import { toEmployee } from './employee-mapper.js';

// Nomes comparam em português sem diferenciar acentos nem maiúsculas (strength 2); a data é texto ISO.
const NAME_COLLATION = { locale: 'pt', strength: 2 } as const;

const OBJECT_ID_FORMAT = /^[0-9a-f]{24}$/i;

const BACKFILL_BATCH_SIZE = 500;

function nameSearchUpdate(document: StoredEmployee): AnyBulkWriteOperation<EmployeeDocument> {
  const nameSearch = normalizeSearchText(document.name);
  return { updateOne: { filter: { _id: document._id }, update: { $set: { nameSearch } } } };
}

/**
 * Repositório de funcionários sobre MongoDB: único lugar da API que conhece Mongoose.
 * Recebe a conexão pronta para que testes e composition root decidam onde gravar.
 */
export class MongooseEmployeeRepository implements EmployeeRepository {
  private readonly model: Model<EmployeeDocument>;

  constructor(connection: Connection) {
    this.model = connection.model<EmployeeDocument>('Employee', employeeSchema, 'employees');
  }

  /** Espera os índices do schema serem criados; o composition root chama na subida. */
  async ensureIndexes(): Promise<void> {
    await this.model.init();
  }

  /**
   * Preenche `nameSearch` nos documentos gravados antes do campo existir (inclusive excluídos, que
   * podem voltar a ser consultados) e devolve quantos atualizou. Idempotente; o composition root
   * chama na subida, antes de aceitar requisições.
   */
  async backfillNameSearch(): Promise<number> {
    const pending = this.model
      .find({ nameSearch: { $exists: false } })
      .select('name')
      .lean<StoredEmployee[]>()
      .cursor();
    let updated = 0;
    let batch: AnyBulkWriteOperation<EmployeeDocument>[] = [];
    for await (const document of pending) {
      batch.push(nameSearchUpdate(document));
      if (batch.length < BACKFILL_BATCH_SIZE) continue;
      updated += await this.flushBackfill(batch);
      batch = [];
    }
    return updated + (await this.flushBackfill(batch));
  }

  async create(data: EmployeeData, createdBy: string): Promise<Employee> {
    const document = await this.model.create({
      ...data,
      nameSearch: normalizeSearchText(data.name),
      createdBy,
      updatedBy: createdBy,
    });
    return toEmployee(document.toObject());
  }

  async findPage(query: EmployeeListQuery): Promise<EmployeePage> {
    const filter = buildListFilter(query);
    const [documents, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ hireDate: 1, name: 1, _id: 1 })
        .collation(NAME_COLLATION)
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean<StoredEmployee[]>(),
      this.model.countDocuments(filter),
    ]);
    return { items: documents.map(toEmployee), total };
  }

  async findById(id: string): Promise<Employee | undefined> {
    if (!OBJECT_ID_FORMAT.test(id)) return undefined;
    const document = await this.model.findOne({ _id: id, ...ACTIVE_ONLY }).lean<StoredEmployee>();
    return document ? toEmployee(document) : undefined;
  }

  async update(id: string, data: EmployeeData, updatedBy: string): Promise<Employee | undefined> {
    if (!OBJECT_ID_FORMAT.test(id)) return undefined;
    const { terminationDate, ...required } = data;
    const searchable = { ...required, nameSearch: normalizeSearchText(data.name), updatedBy };
    const changes =
      terminationDate === undefined
        ? { $set: searchable, $unset: { terminationDate: '' } }
        : { $set: { ...searchable, terminationDate } };
    const document = await this.model
      .findOneAndUpdate({ _id: id, ...ACTIVE_ONLY }, changes, { returnDocument: 'after' })
      .lean<StoredEmployee>();
    return document ? toEmployee(document) : undefined;
  }

  async softDelete(id: string, deletedAt: Date, deletedBy: string): Promise<boolean> {
    if (!OBJECT_ID_FORMAT.test(id)) return false;
    const result = await this.model.updateOne(
      { _id: id, ...ACTIVE_ONLY },
      { deletedAt, deletedBy },
    );
    return result.matchedCount === 1;
  }

  private async flushBackfill(batch: AnyBulkWriteOperation<EmployeeDocument>[]): Promise<number> {
    if (batch.length === 0) return 0;
    const result = await this.model.bulkWrite(batch);
    return result.modifiedCount;
  }
}
