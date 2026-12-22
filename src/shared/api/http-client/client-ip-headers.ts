import "server-only";

import { headers } from "next/headers";

/**
 * Extrai o primeiro IP de um header que pode carregar uma cadeia separada por virgulas
 * (ex.: `x-forwarded-for: "198.51.100.1, 10.0.0.1"`).
 */
function firstIp(value: string | null): string | null {
  if (!value) return null;

  const candidate = value.split(",")[0]?.trim();

  return candidate && candidate.length > 0 ? candidate : null;
}

/**
 * Monta os headers que autenticam o BFF perante a API e informam o IP real do visitante
 * para o rate limit (SUC-47).
 *
 * Sem `BFF_SECRET` configurado (ex.: desenvolvimento local ou antes do cadastro da env),
 * retorna objeto vazio e a API usa o fallback `request.ip`.
 *
 * Ordem de leitura do IP:
 * 1. `x-vercel-forwarded-for` — injetado pela borda da Vercel, nao forjavel pelo cliente;
 * 2. `x-real-ip` — fallback de proxy reverso;
 * 3. `x-forwarded-for` — primeiro endereco da cadeia (desenvolvimento/outros proxies).
 */
export async function getBffOriginHeaders(): Promise<Record<string, string>> {
  const bffSecret = process.env.BFF_SECRET?.trim();

  if (!bffSecret) return {};

  let requestHeaders: Headers;

  try {
    requestHeaders = await headers();
  } catch {
    return {};
  }

  const clientIp =
    firstIp(requestHeaders.get("x-vercel-forwarded-for")) ??
    firstIp(requestHeaders.get("x-real-ip")) ??
    firstIp(requestHeaders.get("x-forwarded-for"));

  if (!clientIp) return {};

  return {
    "X-BFF-Secret": bffSecret,
    "X-Client-IP": clientIp,
  };
}
