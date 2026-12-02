import type { ClosingPeriod } from '@crud-funcionarios/domain';
import { Schema, type Types } from 'mongoose';

/** Forma do documento na coleção `employees`; datas e horas ficam como texto, como o domínio as trafega. */
export interface EmployeeDocument {
  name: string;
  hireDate: string;
  terminationDate?: string;
  shiftStart: string;
  shiftEnd: string;
  closingPeriod: ClosingPeriod;
  /**
   * Nome sem acentos e em minúsculas, só para o filtro por nome (o MongoDB não ignora acentos em
   * `$regex`). Mantido pelo repositório; documentos anteriores ao campo são preenchidos na subida.
   */
  nameSearch?: string;
  createdAt?: Date;
  updatedAt?: Date;
  /** Autoria (ver issue #11): `username` do usuário autenticado em cada operação. */
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  /** Presente só em funcionário excluído logicamente (ver ADR 0003). */
  deletedAt?: Date;
}

/** Documento como lido do banco (com `lean()` ou `toObject()`). */
export type StoredEmployee = EmployeeDocument & { _id: Types.ObjectId };

/**
 * Schema só de persistência: tipos, índices e timestamps. As regras de validade vivem
 * no pacote de domínio (ver docs/adr/0002-dominio-como-unica-fonte-de-validacao.md).
 */
export const employeeSchema = new Schema<EmployeeDocument>(
  {
    name: String,
    hireDate: String,
    terminationDate: String,
    shiftStart: String,
    shiftEnd: String,
    closingPeriod: String,
    nameSearch: String,
    deletedAt: Date,
    createdBy: String,
    updatedBy: String,
    deletedBy: String,
  },
  { timestamps: true },
);

employeeSchema.index({ name: 1 });
employeeSchema.index({ hireDate: 1 });
employeeSchema.index({ nameSearch: 1 });
