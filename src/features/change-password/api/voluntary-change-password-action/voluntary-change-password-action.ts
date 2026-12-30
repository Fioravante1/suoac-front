"use server";

import { httpClient, HttpError, endpoints } from "@/shared/api/http-client";
import { unavailableMessageOr } from "@/shared/api/request-timeout";
import { createSession, toSessionLifetime } from "@/shared/auth/session";
import { SESSION_EXPIRED_MESSAGE } from "@/shared/auth";

import { voluntaryChangePasswordSchema } from "../../model/voluntary-change-password-schema";
import type { VoluntaryChangePasswordResponseDto } from "../change-password.dto";

export interface VoluntaryChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  revokeOtherSessions: boolean;
}

export type VoluntaryChangePasswordResult =
  | { ok: true; revokedSessionsCount: number; changedAt: string }
  | {
      ok: false;
      error: string;
      /** Campo ao qual a recusa pertence (401 → senha atual, 422 → nova senha). */
      field?: "currentPassword" | "newPassword";
      /** Tentativas que restam na janela de 15 minutos, no `401` de senha atual incorreta. */
      remainingAttempts?: number;
      /** Presente quando o bloqueio por tentativas esta valendo (`429`). */
      lockedUntil?: string;
      retryAfterSeconds?: number;
      /** A API ja trocou a senha, mas a sessao nova nao foi gravada: a pessoa precisa entrar de novo. */
      passwordChanged?: true;
    };

const SESSION_NOT_SAVED_ERROR =
  "Sua senha foi alterada, mas não conseguimos manter você conectado. Entre novamente com a nova senha.";
const GENERIC_ERROR = "Não foi possível alterar a senha. Tente novamente.";
const TOO_MANY_REQUESTS_ERROR = "Muitas requisições em pouco tempo. Tente novamente em instantes.";

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

/**
 * So o bloqueio por tentativas da API (`PASSWORD_CHANGE_LOCKED`, com `lockedUntil`) vira a faixa de
 * bloqueio. Qualquer outro `429`, como o do limitador de requisicoes, e so "tente em instantes".
 */
function mapTooManyRequests(body: HttpError["body"]): VoluntaryChangePasswordResult {
  if (body?.code !== "PASSWORD_CHANGE_LOCKED" || typeof body.lockedUntil !== "string") {
    return { ok: false, error: TOO_MANY_REQUESTS_ERROR };
  }

  return {
    ok: false,
    error: "Muitas tentativas incorretas. Aguarde antes de tentar novamente.",
    lockedUntil: body.lockedUntil,
    retryAfterSeconds: readNumber(body.retryAfterSeconds),
  };
}

/** Mapeia a falha do backend para o resultado da tela, com early returns. */
function mapError(error: unknown): VoluntaryChangePasswordResult {
  if (!(error instanceof HttpError)) {
    return { ok: false, error: GENERIC_ERROR };
  }

  // Refresh falhou no http-client → sessao apagada: aciona o fluxo de relogin.
  if (error.message === SESSION_EXPIRED_MESSAGE) {
    return { ok: false, error: SESSION_EXPIRED_MESSAGE };
  }

  if (error.status === 429) {
    return mapTooManyRequests(error.body);
  }

  if (error.status === 401 && error.body?.code === "INVALID_CURRENT_PASSWORD") {
    return {
      ok: false,
      field: "currentPassword",
      error: "Senha atual incorreta.",
      remainingAttempts: readNumber(error.body.remainingAttempts),
    };
  }

  // Qualquer outro 401 ("Credenciais invalidas") e sessao ou usuario invalido: forca o relogin.
  if (error.status === 401) {
    return { ok: false, error: SESSION_EXPIRED_MESSAGE };
  }

  if (error.status === 422) {
    return { ok: false, field: "newPassword", error: "A nova senha deve ser diferente da atual." };
  }

  if (error.status === 400) {
    return { ok: false, error: "Verifique os campos e tente novamente." };
  }

  return { ok: false, error: unavailableMessageOr(error, GENERIC_ERROR) };
}

/**
 * Troca de senha pedida de dentro do painel (menu da conta e tela Mais). Ao contrario de
 * `changePasswordAction`, a do primeiro acesso, **nao redireciona**: a pessoa continua onde estava,
 * com os cookies de sessao renovados, e o modal mostra a conclusao.
 */
export async function voluntaryChangePasswordAction(
  input: VoluntaryChangePasswordInput,
): Promise<VoluntaryChangePasswordResult> {
  const parsed = voluntaryChangePasswordSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Dados inválidos. Verifique os campos e tente novamente." };
  }

  let response: VoluntaryChangePasswordResponseDto;

  try {
    response = await httpClient<VoluntaryChangePasswordResponseDto>(endpoints.auth.changePassword, {
      method: "POST",
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: parsed.data.revokeOtherSessions,
      },
    });
  } catch (error) {
    return mapError(error);
  }

  /*
   * Daqui em diante a senha ja mudou. Se gravar a sessao falhar, dizer "nao foi possivel alterar"
   * mandaria a pessoa tentar de novo com a senha antiga, que nao vale mais.
   */
  try {
    await createSession(
      response.accessToken,
      response.refreshToken,
      {
        id: response.user.id,
        name: response.user.name,
        email: response.user.email,
        role: response.user.role,
        isActive: response.user.isActive,
        circuitId: response.user.circuitId,
        congregationId: response.user.congregationId,
        mustChangePassword: response.user.mustChangePassword,
      },
      toSessionLifetime(response),
    );
  } catch {
    return { ok: false, error: SESSION_NOT_SAVED_ERROR, passwordChanged: true };
  }

  return { ok: true, revokedSessionsCount: response.revokedSessionsCount, changedAt: response.changedAt };
}
