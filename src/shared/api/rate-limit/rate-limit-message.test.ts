import { describe, expect, it } from "vitest";

import { rateLimitMessage } from "./rate-limit-message";

describe("rateLimitMessage", () => {
  it.each([
    [1, "1 segundo"],
    [15, "15 segundos"],
    [29.2, "30 segundos"],
    [60, "1 minuto"],
    [61, "2 minutos"],
    [120, "2 minutos"],
  ])("informa a espera de %s s como %s", (retryAfterSeconds, wait) => {
    expect(rateLimitMessage({ code: "LOGIN_THROTTLED", retryAfterSeconds })).toBe(
      `Muitas tentativas. Aguarde ${wait} e tente de novo.`,
    );
  });

  it.each([undefined, null, "texto", {}, { retryAfterSeconds: "15" }, { retryAfterSeconds: 0 }])(
    "não inventa prazo quando a API não informa um: %j",
    (body) => {
      expect(rateLimitMessage(body)).toBe(
        "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.",
      );
    },
  );
});
