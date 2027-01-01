import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { routes } from "@/shared/config";
import { toInternalPath } from "@/shared/lib/navigation";

import { DEFER_RENEWAL_HEADER, RENEWAL_REQUIRED_CODE } from "../constants";
import { refreshSession } from "../refresh-session";
import type { RenewalOutcome } from "../renewal-outcome";
import { requiresSession } from "../route-guard";
import { deleteSession, getAccessToken, getRefreshToken, getSession } from "../session";

import { isAccessTokenExpired } from "./access-token-expiry";
import {
  readRenewalAttempt,
  toRenewalKey,
  withoutRenewalAttempt,
  withRenewalAttempt,
  type RenewalAttempt,
} from "./renewal-attempt";

/**
 * O que o proxy faz com a requisicao:
 *
 * - `respond`: devolver esta resposta, que manda o navegador refazer a requisicao ou voltar a pagina;
 * - `continue`: seguir, com o resultado da renovacao (se houver o que tratar) e, numa requisicao refeita,
 *   o endereco sem a anotacao da tentativa.
 */
export type SessionRenewal =
  | { action: "respond"; response: NextResponse }
  | { action: "continue"; outcome: RenewalOutcome | null; cleanUrl: URL | null };

/**
 * Espera antes de cada nova tentativa da aba recusada: da tempo de os cookies que a outra aba recebeu
 * chegarem ao navegador. Acabadas as esperas, a sessao e dada por encerrada.
 */
const RETRY_DELAYS_MS: readonly number[] = [300, 1_000];

/**
 * Renova a sessao **antes** de a Server Action ou a exportacao rodar.
 *
 * Cada requisicao so enxerga os cookies que o navegador mandou nela. Se outra aba renovou no meio do
 * caminho, reler `cookies()` devolve o token velho: so uma requisicao nova traz os novos. Por isso a
 * resposta aqui e um `307` para o mesmo endereco, que faz o navegador reenviar metodo, corpo e
 * cabecalhos com os cookies que tiver naquele instante. Como nada rodou ainda, refazer a requisicao
 * nunca repete uma inscricao ou um pagamento.
 *
 * Quem renova tambem responde `307`: assim os cookies novos chegam ao navegador na hora, e nao so
 * quando a action terminar, e a outra aba os encontra na tentativa seguinte.
 *
 * A leitura que divide a renovacao com as outras da aba (`DEFER_RENEWAL_HEADER`) nao renova: e avisada, e
 * tenta de novo depois. Sem o cabecalho, ou ja na segunda tentativa, vale o caminho acima.
 *
 * Trata ainda a entrada com `sessionExpired=true`: ela confere se a sessao acabou mesmo antes de mostrar
 * o formulario, e devolve a pessoa a pagina quando outra aba a manteve viva.
 */
export async function renewSession(request: NextRequest): Promise<SessionRenewal> {
  const url = new URL(request.nextUrl.toString());
  const attempt = readRenewalAttempt(url);
  const isExpiredLogin = isExpiredLoginRequest(request);

  function proceed(outcome: RenewalOutcome | null = null): SessionRenewal {
    return { action: "continue", outcome, cleanUrl: attempt ? withoutRenewalAttempt(url) : null };
  }

  function replay(nextAttempt: RenewalAttempt): SessionRenewal {
    return redirectTo(withRenewalAttempt(url, nextAttempt));
  }

  /** A sessao vale: a requisicao segue, e a entrada devolve a pessoa a pagina em que estava. */
  function resume(): SessionRenewal {
    if (!isExpiredLogin) return proceed();

    return redirectTo(new URL(toInternalPath(url.searchParams.get("returnUrl")) ?? routes.dashboard, url));
  }

  async function end(): Promise<SessionRenewal> {
    if (!isExpiredLogin) return proceed("ended");

    await deleteSession();

    // O endereco da entrada fica na barra do navegador: volta a ele sem a anotacao da tentativa.
    return attempt ? redirectTo(withoutRenewalAttempt(url)) : proceed();
  }

  if (!isExpiredLogin && !callsApi(request)) return proceed();

  const user = await getSession();

  if (!user) return proceed();

  const refreshToken = await getRefreshToken();

  if (!refreshToken) return isExpiredLogin ? end() : proceed();

  const userKey = await toRenewalKey(user.id);

  if (attempt && !isExpiredLogin && attempt.userKey !== userKey) return proceed("other-account");

  // Renovada ha um instante: se ainda parece vencida, o relogio daqui e que esta adiantado.
  if (attempt && attempt.refusedTokenKey === null) return resume();

  const tokenKey = await toRenewalKey(refreshToken);
  const wasRefused = attempt?.refusedTokenKey === tokenKey;
  const mustConfirm = isExpiredLogin && !attempt;

  if (!wasRefused && !mustConfirm && !isAccessTokenExpired(await getAccessToken())) return resume();

  if (!attempt && defersRenewal(request)) {
    return requireRenewal(withRenewalAttempt(url, { refusals: 0, userKey, refusedTokenKey: null }));
  }

  // Token ja recusado nao volta a valer: so interessa saber se o navegador trouxe outro.
  const result = wasRefused ? null : await refreshSession();

  if (result?.status === "unavailable") return proceed("unavailable");
  if (result?.status === "renewed" && isExpiredLogin) return resume();
  if (result?.status === "renewed") return replay({ refusals: 0, userKey, refusedTokenKey: null });

  const previousRefusals = attempt?.refusals ?? 0;
  const delay = RETRY_DELAYS_MS.at(previousRefusals);

  if (delay === undefined) return end();

  await new Promise((resolve) => setTimeout(resolve, delay));

  return replay({ refusals: previousRefusals + 1, userKey, refusedTokenKey: tokenKey });
}

function redirectTo(url: URL): SessionRenewal {
  const response = NextResponse.redirect(url, 307);

  response.headers.set("Cache-Control", "no-store");

  return { action: "respond", response };
}

/** O endereco leva a conta de quem leu, como o da requisicao refeita: outra conta nao recebe a resposta. */
function requireRenewal({ pathname, search }: URL): SessionRenewal {
  const response = NextResponse.json(
    {
      statusCode: 401,
      message: "Renove a sessão e tente de novo.",
      code: RENEWAL_REQUIRED_CODE,
      retryPath: `${pathname}${search}`,
    },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );

  return { action: "respond", response };
}

function defersRenewal(request: NextRequest): boolean {
  return (
    request.method === "GET" &&
    request.nextUrl.pathname.startsWith("/api/") &&
    request.headers.has(DEFER_RENEWAL_HEADER)
  );
}

/** Server Action de tela privada ou Route Handler: o que usa o token de acesso. */
function callsApi(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) return true;

  return request.method === "POST" && request.headers.has("next-action") && requiresSession(pathname);
}

function isExpiredLoginRequest(request: NextRequest): boolean {
  const { pathname, searchParams } = request.nextUrl;

  return request.method === "GET" && pathname === routes.login && searchParams.get("sessionExpired") === "true";
}
