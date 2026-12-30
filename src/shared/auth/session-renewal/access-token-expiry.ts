/** Folga para o token nao vencer entre a conferencia aqui e a chegada na API. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * Diz se o token de acesso ja venceu, pelo `exp` dele, sem conferir a assinatura: quem a confere e a API.
 * Token ausente vale como vencido. Token que nao da para ler vale como valido, e o `401` da API decide.
 */
export function isAccessTokenExpired(token: string | null, now = Date.now()): boolean {
  if (!token) return true;

  const expiresAt = readExpiry(token);

  return expiresAt !== null && expiresAt - EXPIRY_MARGIN_MS <= now;
}

function readExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as {
      exp?: unknown;
    };

    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}
