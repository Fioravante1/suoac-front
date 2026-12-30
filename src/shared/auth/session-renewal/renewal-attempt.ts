/**
 * O que uma tentativa de renovacao conta a seguinte.
 *
 * Vai no endereco, e nao num cookie, porque o cookie e das abas todas: uma leria a tentativa da outra.
 * Conta e token viajam so como resumo (`toRenewalKey`), porque endereco entra em log de acesso.
 */
export interface RenewalAttempt {
  /** Quantas vezes a renovacao ja foi recusada nesta requisicao. */
  refusals: number;
  /** De quem era a sessao quando a requisicao saiu da aba. */
  userKey: string;
  /** O token recusado; `null` quando a renovacao deu certo e so falta refazer a requisicao. */
  refusedTokenKey: string | null;
}

const ATTEMPT_PARAM = "_renewal";
const ATTEMPT_PATTERN = /^(\d)\.([\w-]{16})(?:\.([\w-]{16}))?$/;

export function readRenewalAttempt(url: URL): RenewalAttempt | null {
  const match = ATTEMPT_PATTERN.exec(url.searchParams.get(ATTEMPT_PARAM) ?? "");

  if (!match) return null;

  return { refusals: Number(match[1]), userKey: match[2], refusedTokenKey: match[3] ?? null };
}

export function withRenewalAttempt(url: URL, { refusals, userKey, refusedTokenKey }: RenewalAttempt): URL {
  const nextUrl = new URL(url);

  nextUrl.searchParams.set(
    ATTEMPT_PARAM,
    [refusals, userKey, refusedTokenKey].filter((part) => part !== null).join("."),
  );

  return nextUrl;
}

export function withoutRenewalAttempt(url: URL): URL {
  const nextUrl = new URL(url);

  nextUrl.searchParams.delete(ATTEMPT_PARAM);

  return nextUrl;
}

export async function toRenewalKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

  return Buffer.from(digest).toString("base64url").slice(0, 16);
}
