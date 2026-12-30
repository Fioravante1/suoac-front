import { describe, expect, it } from "vitest";

import { isAccessTokenExpired } from "./access-token-expiry";

const NOW = Date.UTC(2026, 11, 30, 12);

function tokenExpiringIn(seconds: number): string {
  const payload = Buffer.from(JSON.stringify({ exp: NOW / 1000 + seconds })).toString("base64url");

  return `cabecalho.${payload}.assinatura`;
}

describe("isAccessTokenExpired", () => {
  it("considera vencido o token ausente, o que passou do prazo e o que vence em instantes", () => {
    expect(isAccessTokenExpired(null, NOW)).toBe(true);
    expect(isAccessTokenExpired(tokenExpiringIn(-1), NOW)).toBe(true);
    expect(isAccessTokenExpired(tokenExpiringIn(30), NOW)).toBe(true);
  });

  it("considera válido o que ainda tem folga", () => {
    expect(isAccessTokenExpired(tokenExpiringIn(31), NOW)).toBe(false);
  });

  it("deixa para a API o token que não dá para ler", () => {
    expect(isAccessTokenExpired("opaco", NOW)).toBe(false);
    expect(isAccessTokenExpired("a.b.c", NOW)).toBe(false);
  });
});
