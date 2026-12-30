import { USER_ROLE_LABELS } from "@/shared/auth";

/**
 * Papéis que um convite pode conceder: coordenador da congregação (convidado
 * pelo circuito) e assistente da congregação (promovido pelo coordenador da
 * própria congregação, SUC-74). Convite nunca concede papel de circuito.
 */
export const INVITATION_ROLES = {
  CONGREGATION_COORDINATOR: "CONGREGATION_COORDINATOR",
  CONGREGATION_ASSISTANT: "CONGREGATION_ASSISTANT",
} as const;

export type InvitationRole = (typeof INVITATION_ROLES)[keyof typeof INVITATION_ROLES];

export const INVITATION_ROLE_LABELS: Record<InvitationRole, string> = {
  CONGREGATION_COORDINATOR: USER_ROLE_LABELS.CONGREGATION_COORDINATOR,
  CONGREGATION_ASSISTANT: USER_ROLE_LABELS.CONGREGATION_ASSISTANT,
};

export function isInvitationRole(value: string): value is InvitationRole {
  return Object.hasOwn(INVITATION_ROLES, value);
}

/**
 * Codigo de maquina que acompanha cada recusa do convite (SUC-36, SUC-68 e SUC-72). O front
 * distingue os estados por ele, e nao pelo texto da mensagem: o `409` sozinho
 * quer dizer "ja usado" na consulta e tambem "e-mail ja cadastrado" no aceite.
 */
export const INVITATION_ERROR_CODES = {
  NOT_FOUND: "INVITATION_NOT_FOUND",
  EXPIRED: "INVITATION_EXPIRED",
  USED: "INVITATION_USED",
  REVOKED: "INVITATION_REVOKED",
  DECLINED: "INVITATION_DECLINED",
  NOT_EXPIRED: "INVITATION_NOT_EXPIRED",
  EMAIL_ALREADY_REGISTERED: "INVITATION_EMAIL_ALREADY_REGISTERED",
  EXISTING_ACCOUNT_PASSWORD_INVALID: "INVITATION_EXISTING_ACCOUNT_PASSWORD_INVALID",
} as const;

export type InvitationErrorCode = (typeof INVITATION_ERROR_CODES)[keyof typeof INVITATION_ERROR_CODES];

/**
 * Convite como a tela de aceite o enxerga: o minimo que o convidado precisa
 * para reconhecer quem convidou e onde vai entrar (`GET /invitations/:token`,
 * SUC-36 e SUC-67). Datas chegam como ISO 8601.
 */
export interface Invitation {
  name: string;
  email: string;
  /** So digitos, ou `null` quando o coordenador do circuito nao informou. */
  phone: string | null;
  role: string;
  invitedBy: string;
  circuit: string;
  circuitCity: string;
  circuitState: string;
  congregation: string;
  congregationCode: string;
  expiresAt: string;
}

/**
 * Contexto que o `410` do convite expirado carrega: a tela mostra para quem o
 * convite foi enviado, por quem e quando valeu.
 */
export interface ExpiredInvitationDetails {
  email: string;
  invitedBy: string;
  sentAt: string;
  expiresAt: string;
}
