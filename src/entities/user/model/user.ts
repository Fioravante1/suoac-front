import type { UserRole } from "@/shared/auth";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  circuitId: string;
  congregationId: string | null;
  /** Troca de senha obrigatória no primeiro acesso. Ausência é tratada como `false`. */
  mustChangePassword?: boolean;
}

/** Dados completos do próprio usuário retornados por `GET` e `PATCH /users/me`. */
export interface UserProfile extends User {
  /** Celular em dígitos (DDD + 8 ou 9 dígitos), ou `null` quando não informado. */
  phone: string | null;
}
