import type { User } from "@/entities/user";

export interface ChangePasswordResponseDto {
  accessToken: string;
  refreshToken: string;
  /** Sessão de "Manter conectado" (SUC-39). Ausência vale como sessão padrão. */
  extendedSession?: boolean;
  /** Tempo de vida do refresh token, em segundos. */
  refreshExpiresIn?: number;
  user: User;
}

/** Resposta da troca voluntaria (SUC-125): a de `AuthResponse` mais o que a tela de conclusao mostra. */
export interface VoluntaryChangePasswordResponseDto extends ChangePasswordResponseDto {
  /** Outras sessoes ativas encerradas; `0` quando a pessoa pediu para mante-las. */
  revokedSessionsCount: number;
  /** ISO 8601 de `User.passwordChangedAt`. */
  changedAt: string;
}
