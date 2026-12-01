/** `GET /auth/password-change-context`: o que o modal de alterar senha precisa saber antes de abrir. */
export interface PasswordChangeContext {
  /** ISO 8601; `null` em conta antiga, sem registro de troca anterior. */
  passwordChangedAt: string | null;
  otherActiveSessionsCount: number;
  /** ISO 8601 do acesso mais recente entre as outras sessoes; `null` sem outras sessoes. */
  lastOtherSessionAt: string | null;
  /** ISO 8601 de quando o bloqueio por tentativas acaba; `null` fora do bloqueio. */
  lockedUntil: string | null;
  /** De 0 a 5, na janela deslizante de 15 minutos. */
  remainingAttempts: number;
}
