import { Schema, type Types } from 'mongoose';

/** Forma do documento na coleção `users`; guarda só o hash da senha. */
export interface UserDocument {
  username: string;
  passwordHash: string;
}

/** Documento como lido do banco (com `lean()` ou `toObject()`). */
export type StoredUser = UserDocument & { _id: Types.ObjectId };

/** Schema só de persistência: o nome de usuário é único. */
export const userSchema = new Schema<UserDocument>(
  { username: { type: String, required: true }, passwordHash: { type: String, required: true } },
  { timestamps: true },
);

userSchema.index({ username: 1 }, { unique: true });
