/**
 * Quem executa uma operação que precisa de autoria. `AuthenticatedUser` já satisfaz esta forma,
 * então o controller repassa o usuário do token sem a regra de negócio conhecer o Express.
 * Guardamos o `username` (legível numa consulta ao banco e estável: não há troca de nome de usuário).
 */
export interface AuditActor {
  username: string;
}

/** Autoria de um funcionário, guardada junto dos timestamps; nunca sai na API pública. */
export interface EmployeeAudit {
  createdBy: string;
  updatedBy: string;
  /** Presente só em funcionário excluído logicamente. */
  deletedBy?: string;
}
