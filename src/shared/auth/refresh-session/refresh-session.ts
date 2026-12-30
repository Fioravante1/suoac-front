import "server-only";

import { endpoints, getBffOriginHeaders } from "@/shared/api/http-client";
import { DEFAULT_TIMEOUT_MS } from "@/shared/api/request-timeout";

import { createSession, getRefreshToken, toSessionLifetime } from "../session";
import type { SessionUser } from "../session";

interface RefreshResponseDto {
  accessToken: string;
  refreshToken: string;
  extendedSession?: boolean;
  refreshExpiresIn?: number;
  user: SessionUser;
}

/**
 * - `renewed`: os cookies novos ja estao gravados;
 * - `refused`: a API recusou o token. Pode ser o fim da sessao ou outra aba que renovou antes, com o
 *   mesmo token; por isso a funcao nao apaga cookie nenhum;
 * - `unavailable`: a API nao respondeu, ou falhou. Nada se sabe sobre a sessao.
 */
export type RefreshResult =
  | { status: "renewed"; accessToken: string }
  | { status: "refused" }
  | { status: "unavailable" };

const REFUSAL_STATUSES: readonly number[] = [400, 401, 403];

export async function refreshSession(
  signal: AbortSignal = AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
): Promise<RefreshResult> {
  const refreshToken = await getRefreshToken();

  if (!refreshToken) {
    return { status: "refused" };
  }

  const baseUrl = process.env.API_BASE_URL;

  if (!baseUrl) {
    return { status: "unavailable" };
  }

  try {
    const bffHeaders = await getBffOriginHeaders();
    const response = await fetch(`${baseUrl}${endpoints.auth.refresh}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...bffHeaders },
      body: JSON.stringify({ refreshToken }),
      signal,
    });

    if (!response.ok) {
      return { status: REFUSAL_STATUSES.includes(response.status) ? "refused" : "unavailable" };
    }

    const data = (await response.json()) as RefreshResponseDto;

    // A renovação preserva o modo: a sessão estendida volta como estendida.
    await createSession(data.accessToken, data.refreshToken, data.user, toSessionLifetime(data));

    return { status: "renewed", accessToken: data.accessToken };
  } catch {
    return { status: "unavailable" };
  }
}
