import type { ApiSchemas } from "@/shared/api";

/** Na troca obrigatoria, so a sessao nova interessa. */
export type ChangePasswordResponseDto = ApiSchemas["AuthResponse"];

/** Resposta da troca voluntaria (SUC-125): a sessao nova mais o que a tela de conclusao mostra. */
export type VoluntaryChangePasswordResponseDto = ApiSchemas["ChangePasswordResponse"];
