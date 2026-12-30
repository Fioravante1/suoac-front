import { describe, expect, it } from "vitest";

import { API_UNAVAILABLE_DIGEST, isApiUnavailableError, unavailableMessageOr } from "./request-timeout";

function buildError(digest?: string): Error {
  return Object.assign(new Error("mensagem do erro"), { digest });
}

describe("isApiUnavailableError", () => {
  it("reconhece o erro pelo digest, que sobrevive a Server Action em produção", () => {
    expect(isApiUnavailableError(buildError(API_UNAVAILABLE_DIGEST))).toBe(true);
  });

  it("ignora os outros erros", () => {
    expect(isApiUnavailableError(buildError("123"))).toBe(false);
    expect(isApiUnavailableError(new Error("x"))).toBe(false);
    expect(isApiUnavailableError({ digest: API_UNAVAILABLE_DIGEST })).toBe(false);
    expect(isApiUnavailableError(null)).toBe(false);
  });
});

describe("unavailableMessageOr", () => {
  it("usa a mensagem do erro quando a API não respondeu", () => {
    expect(unavailableMessageOr(buildError(API_UNAVAILABLE_DIGEST), "genérica")).toBe("mensagem do erro");
  });

  it("usa a de quem chamou nos outros casos", () => {
    expect(unavailableMessageOr(buildError(), "genérica")).toBe("genérica");
    expect(unavailableMessageOr("texto", "genérica")).toBe("genérica");
  });
});
