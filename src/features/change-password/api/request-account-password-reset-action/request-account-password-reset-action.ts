"use server";

import { z } from "zod";

import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";
import { getSession } from "@/shared/auth/session";

export type RequestAccountPasswordResetResult = { status: "success" } | { status: "error"; message: string };

const emailSchema = z.object({ email: z.string().trim().email() });

const GENERIC_ERROR = "Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.";
const RATE_LIMIT_ERROR = "Você já pediu o link várias vezes. Tente novamente em até 1 hora.";

/**
 * Pede o link de redefinicao para o e-mail da propria conta, a partir do modal de alterar senha
 * ("Esqueceu a senha atual?"). Usa o mesmo `POST /auth/password-reset-requests` da tela de entrada,
 * que responde `204` a qualquer e-mail. A sessao atual segue valendo ate a nova senha ser criada.
 */
export async function requestAccountPasswordResetAction(): Promise<RequestAccountPasswordResetResult> {
  // O e-mail vem da sessao, no servidor: o cliente nao escolhe para quem o link vai.
  const session = await getSession();
  const parsed = emailSchema.safeParse({ email: session?.email });

  if (!parsed.success) {
    return { status: "error", message: "Não encontramos o e-mail da sua conta. Entre novamente e tente de novo." };
  }

  try {
    await httpClient<void>(endpoints.auth.passwordResetRequests, { method: "POST", body: parsed.data });

    return { status: "success" };
  } catch (error) {
    if (error instanceof HttpError && error.status === 429) {
      return { status: "error", message: RATE_LIMIT_ERROR };
    }

    return { status: "error", message: GENERIC_ERROR };
  }
}
