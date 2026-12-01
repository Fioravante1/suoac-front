import { z } from "zod";

import { changePasswordSchema } from "../change-password-schema";

/**
 * Troca voluntaria, a partir do menu da conta (SUC-125): as mesmas regras do primeiro acesso mais a
 * escolha de encerrar ou nao as sessoes dos outros dispositivos. No primeiro acesso a API sempre
 * encerra (`revokeOtherSessions` ausente vale `true`), por isso o campo mora so aqui.
 */
export const voluntaryChangePasswordSchema = changePasswordSchema.and(z.object({ revokeOtherSessions: z.boolean() }));

export type VoluntaryChangePasswordValues = z.infer<typeof voluntaryChangePasswordSchema>;
