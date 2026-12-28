import type { USER_ROLES } from "@/shared/auth";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
}

/** Quem cuida da congregação, sem contato: o assistente também lê esta lista. */
export interface TeamMemberSummary {
  id: string;
  name: string;
  role: typeof USER_ROLES.CONGREGATION_COORDINATOR | typeof USER_ROLES.CONGREGATION_ASSISTANT;
}

export interface PendingAssistantInvitation {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface CongregationTeam {
  congregation: {
    id: string;
    name: string;
    code: string;
  };
  coordinator: TeamMember | null;
  assistant: TeamMember | null;
  pendingInvitation: PendingAssistantInvitation | null;
}

export interface TeamPermissionRow {
  label: string;
  coordinator: boolean;
  assistant: boolean;
}

export const TEAM_PERMISSIONS: readonly TeamPermissionRow[] = [
  { label: "Cadastrar passageiros", coordinator: true, assistant: true },
  { label: "Registrar pagamentos", coordinator: true, assistant: true },
  { label: "Editar e remover passageiros", coordinator: true, assistant: true },
  { label: "Finalizar e reabrir a lista", coordinator: true, assistant: false },
  { label: "Promover ou remover assistente", coordinator: true, assistant: false },
  { label: "Ver outras congregações", coordinator: false, assistant: false },
] as const;
