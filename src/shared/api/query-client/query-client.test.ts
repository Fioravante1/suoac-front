import { describe, it, expect, vi, beforeEach } from "vitest";

import { SESSION_EXPIRED_MESSAGE, PASSWORD_CHANGE_REQUIRED_MESSAGE } from "@/shared/auth/constants";
import { resetSessionRedirect } from "@/shared/auth/session-redirect";

import { fetchRead } from "../read-client";
import { API_UNAVAILABLE_DIGEST } from "../request-timeout";

import { createQueryClient } from "./query-client";

const mockLocationHref = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  resetSessionRedirect();

  Object.defineProperty(window, "location", {
    value: {
      origin: "https://suoac.com",
      pathname: "/congregations",
      search: "?page=2",
      get href() {
        return `${this.pathname}${this.search}`;
      },
      set href(url: string) {
        mockLocationHref(url);
      },
    },
    writable: true,
  });
});

describe("query-client handleAuthError", () => {
  it("redireciona para login quando erro tem SESSION_EXPIRED_MESSAGE", () => {
    const client = createQueryClient();
    const cache = client.getQueryCache();

    cache.config.onError?.(new Error(SESSION_EXPIRED_MESSAGE), undefined!);

    expect(mockLocationHref).toHaveBeenCalledWith(
      "https://suoac.com/login?sessionExpired=true&returnUrl=%2Fcongregations%3Fpage%3D2",
    );
  });

  it("redireciona para a troca de senha quando erro tem PASSWORD_CHANGE_REQUIRED_MESSAGE", () => {
    const client = createQueryClient();
    const cache = client.getQueryCache();

    cache.config.onError?.(new Error(PASSWORD_CHANGE_REQUIRED_MESSAGE), undefined!);

    expect(mockLocationHref).toHaveBeenCalledWith("https://suoac.com/change-password");
  });

  it("nao redireciona para outros erros", () => {
    const client = createQueryClient();
    const cache = client.getQueryCache();

    cache.config.onError?.(new Error("Internal server error"), undefined!);

    expect(mockLocationHref).not.toHaveBeenCalled();
  });

  it("so redireciona uma vez (gate isRedirecting)", () => {
    const client = createQueryClient();
    const cache = client.getQueryCache();

    cache.config.onError?.(new Error(SESSION_EXPIRED_MESSAGE), undefined!);
    cache.config.onError?.(new Error(SESSION_EXPIRED_MESSAGE), undefined!);

    expect(mockLocationHref).toHaveBeenCalledTimes(1);
  });
});

describe("query-client throwOnError", () => {
  it("propaga erros genericos para o error boundary", () => {
    const client = createQueryClient();
    const throwOnError = client.getDefaultOptions().queries?.throwOnError;

    expect(typeof throwOnError).toBe("function");

    if (typeof throwOnError === "function") {
      const result = throwOnError(new Error("Internal server error"), undefined!);
      expect(result).toBe(true);
    }
  });

  it("nao propaga erro de sessao expirada para o error boundary", () => {
    const client = createQueryClient();
    const throwOnError = client.getDefaultOptions().queries?.throwOnError;

    if (typeof throwOnError === "function") {
      const result = throwOnError(new Error(SESSION_EXPIRED_MESSAGE), undefined!);
      expect(result).toBe(false);
    }
  });

  it("nao propaga erro de troca de senha obrigatoria para o error boundary", () => {
    const client = createQueryClient();
    const throwOnError = client.getDefaultOptions().queries?.throwOnError;

    if (typeof throwOnError === "function") {
      const result = throwOnError(new Error(PASSWORD_CHANGE_REQUIRED_MESSAGE), undefined!);
      expect(result).toBe(false);
    }
  });
});

describe("query-client retry", () => {
  it("desabilita retry para erro de sessao expirada", () => {
    const client = createQueryClient();
    const retryFn = client.getDefaultOptions().queries?.retry;

    expect(typeof retryFn).toBe("function");

    if (typeof retryFn === "function") {
      const result = retryFn(0, new Error(SESSION_EXPIRED_MESSAGE));
      expect(result).toBe(false);
    }
  });

  it("desabilita retry para erro de troca de senha obrigatoria", () => {
    const client = createQueryClient();
    const retryFn = client.getDefaultOptions().queries?.retry;

    if (typeof retryFn === "function") {
      const result = retryFn(0, new Error(PASSWORD_CHANGE_REQUIRED_MESSAGE));
      expect(result).toBe(false);
    }
  });

  it("nao repete a consulta que ja esperou o prazo inteiro", () => {
    const client = createQueryClient();
    const retryFn = client.getDefaultOptions().queries?.retry;
    const error = Object.assign(new Error("An error occurred"), { digest: API_UNAVAILABLE_DIGEST });

    if (typeof retryFn === "function") {
      expect(retryFn(0, error)).toBe(false);
    }
  });

  it("permite retry para outros erros dentro do limite", () => {
    const client = createQueryClient();
    const retryFn = client.getDefaultOptions().queries?.retry;

    if (typeof retryFn === "function") {
      expect(retryFn(0, new Error("Network error"))).toBe(true);
      expect(retryFn(1, new Error("Network error"))).toBe(false);
    }
  });
});

/** Um `fetch` não traz `digest`: a rota manda `code`, e o `ReadError` o põe no lugar. */
describe("query-client com erro de leitura por rota", () => {
  async function readWith(status: number, body: object): Promise<Error> {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, { status })));
    const error = await fetchRead("/api/users/me").catch((reason: Error) => reason);
    vi.unstubAllGlobals();

    return error as Error;
  }

  it("leva ao login e à troca de senha", async () => {
    const { config } = createQueryClient().getQueryCache();
    config.onError?.(await readWith(401, { statusCode: 401, message: SESSION_EXPIRED_MESSAGE }), undefined!);
    expect(mockLocationHref).toHaveBeenCalledWith(expect.stringContaining("/login?sessionExpired=true"));

    resetSessionRedirect();
    config.onError?.(await readWith(403, { statusCode: 403, message: PASSWORD_CHANGE_REQUIRED_MESSAGE }), undefined!);
    expect(mockLocationHref).toHaveBeenLastCalledWith(expect.stringContaining("/change-password"));
  });

  it("não repete a leitura que já esperou o prazo inteiro", async () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry as (count: number, error: Error) => boolean;

    expect(retry(0, await readWith(504, { message: "A API não respondeu.", code: API_UNAVAILABLE_DIGEST }))).toBe(
      false,
    );
    expect(retry(0, await readWith(429, { message: "Muitas tentativas." }))).toBe(true);
  });
});
