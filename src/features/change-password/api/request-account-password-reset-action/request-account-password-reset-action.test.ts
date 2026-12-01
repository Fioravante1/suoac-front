import { describe, it, expect, vi, beforeEach } from "vitest";

const { httpClientMock, getSessionMock, HttpError } = vi.hoisted(() => {
  class HttpError extends Error {
    constructor(
      public readonly status: number,
      message: string,
    ) {
      super(message);
      this.name = "HttpError";
    }
  }

  return { httpClientMock: vi.fn(), getSessionMock: vi.fn(), HttpError };
});

vi.mock("@/shared/api/http-client", () => ({
  httpClient: (...args: unknown[]) => httpClientMock(...args),
  HttpError,
  endpoints: { auth: { passwordResetRequests: "/auth/password-reset-requests" } },
}));

vi.mock("@/shared/auth/session", () => ({ getSession: (...args: unknown[]) => getSessionMock(...args) }));

import { requestAccountPasswordResetAction } from "./request-account-password-reset-action";

describe("requestAccountPasswordResetAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionMock.mockResolvedValue({ email: "marcos@gmail.com" });
  });

  it("pede o link para o e-mail da conta", async () => {
    httpClientMock.mockResolvedValue(undefined);

    expect(await requestAccountPasswordResetAction()).toEqual({ status: "success" });
    expect(httpClientMock).toHaveBeenCalledWith("/auth/password-reset-requests", {
      method: "POST",
      body: { email: "marcos@gmail.com" },
    });
  });

  it("lê o e-mail da sessão no servidor, sem aceitar outro do cliente", async () => {
    getSessionMock.mockResolvedValue({ email: "outra@gmail.com" });
    httpClientMock.mockResolvedValue(undefined);

    await requestAccountPasswordResetAction();

    expect(httpClientMock.mock.calls[0][1].body).toEqual({ email: "outra@gmail.com" });
  });

  it("não chama a API sem sessão", async () => {
    getSessionMock.mockResolvedValue(null);

    const result = await requestAccountPasswordResetAction();

    expect(result.status).toBe("error");
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("429 → pede para aguardar", async () => {
    httpClientMock.mockRejectedValue(new HttpError(429, "Too many"));

    expect(await requestAccountPasswordResetAction()).toEqual({
      status: "error",
      message: "Você já pediu o link várias vezes. Tente novamente em até 1 hora.",
    });
  });

  it("outra falha → mensagem genérica", async () => {
    httpClientMock.mockRejectedValue(new Error("fetch failed"));

    expect(await requestAccountPasswordResetAction()).toMatchObject({ status: "error" });
  });
});
