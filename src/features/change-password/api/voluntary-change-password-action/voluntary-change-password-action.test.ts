import { describe, it, expect, vi, beforeEach } from "vitest";

import { SESSION_EXPIRED_MESSAGE } from "@/shared/auth";

const { httpClientMock, createSessionMock, redirectMock, HttpError } = vi.hoisted(() => {
  class HttpError extends Error {
    constructor(
      public readonly status: number,
      message: string,
      public readonly body?: Record<string, unknown>,
    ) {
      super(message);
      this.name = "HttpError";
    }
  }

  return {
    httpClientMock: vi.fn(),
    createSessionMock: vi.fn(),
    redirectMock: vi.fn(),
    HttpError,
  };
});

vi.mock("@/shared/api/http-client", () => ({
  httpClient: (...args: unknown[]) => httpClientMock(...args),
  HttpError,
  endpoints: { auth: { changePassword: "/auth/change-password" } },
}));

vi.mock("@/shared/auth/session", () => ({
  createSession: (...args: unknown[]) => createSessionMock(...args),
  toSessionLifetime: (response: { extendedSession?: boolean; refreshExpiresIn?: number }) => ({
    extended: response.extendedSession === true,
    refreshExpiresIn: response.refreshExpiresIn ?? 604800,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

import { API_UNAVAILABLE_DIGEST, WRITE_TIMEOUT_MESSAGE } from "@/shared/api/request-timeout";
import { voluntaryChangePasswordAction } from "./voluntary-change-password-action";

const validInput = {
  currentPassword: "80275@Suoac",
  newPassword: "NovaSenha@Forte123",
  confirmPassword: "NovaSenha@Forte123",
  revokeOtherSessions: true,
};

const userResponse = {
  id: "u1",
  name: "Coordenador",
  email: "coord@suoac.dev",
  role: "CONGREGATION_COORDINATOR",
  isActive: true,
  circuitId: "c1",
  congregationId: "g1",
  mustChangePassword: false,
};

describe("voluntaryChangePasswordAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("troca a senha, renova a sessão e não redireciona", async () => {
    httpClientMock.mockResolvedValue({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      user: userResponse,
      revokedSessionsCount: 3,
      changedAt: "2026-11-30T14:30:00.000Z",
    });

    const result = await voluntaryChangePasswordAction(validInput);

    expect(httpClientMock).toHaveBeenCalledWith("/auth/change-password", {
      method: "POST",
      body: { currentPassword: "80275@Suoac", newPassword: "NovaSenha@Forte123", revokeOtherSessions: true },
    });
    expect(createSessionMock).toHaveBeenCalledWith(
      "new-access",
      "new-refresh",
      expect.objectContaining({ id: "u1", mustChangePassword: false }),
      { extended: false, refreshExpiresIn: 604800 },
    );
    expect(redirectMock).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, revokedSessionsCount: 3, changedAt: "2026-11-30T14:30:00.000Z" });
  });

  it("envia revokeOtherSessions falso quando a pessoa mantém os outros dispositivos", async () => {
    httpClientMock.mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: userResponse,
      revokedSessionsCount: 0,
      changedAt: "2026-11-30T14:30:00.000Z",
    });

    const result = await voluntaryChangePasswordAction({ ...validInput, revokeOtherSessions: false });

    expect(httpClientMock.mock.calls[0][1].body.revokeOtherSessions).toBe(false);
    expect(result).toMatchObject({ ok: true, revokedSessionsCount: 0 });
  });

  it("recusa dados inválidos sem chamar a API", async () => {
    const result = await voluntaryChangePasswordAction({
      ...validInput,
      newPassword: "curta",
      confirmPassword: "curta",
    });

    expect(result.ok).toBe(false);
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("401 de senha atual incorreta → campo da senha atual com as tentativas restantes", async () => {
    httpClientMock.mockRejectedValue(
      new HttpError(401, "Senha atual incorreta", {
        code: "INVALID_CURRENT_PASSWORD",
        remainingAttempts: 4,
      }),
    );

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      field: "currentPassword",
      error: "Senha atual incorreta.",
      remainingAttempts: 4,
    });
    expect(createSessionMock).not.toHaveBeenCalled();
  });

  it("401 sem código (credenciais inválidas) → sessão expirada", async () => {
    httpClientMock.mockRejectedValue(new HttpError(401, "Credenciais invalidas"));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({ ok: false, error: SESSION_EXPIRED_MESSAGE });
  });

  it("401 de refresh falho → sessão expirada", async () => {
    httpClientMock.mockRejectedValue(new HttpError(401, SESSION_EXPIRED_MESSAGE));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({ ok: false, error: SESSION_EXPIRED_MESSAGE });
  });

  it("429 → bloqueio, com quando acaba e em quantos segundos", async () => {
    httpClientMock.mockRejectedValue(
      new HttpError(429, "Muitas tentativas incorretas. Aguarde antes de tentar novamente.", {
        code: "PASSWORD_CHANGE_LOCKED",
        lockedUntil: "2026-11-30T19:50:00.000Z",
        retryAfterSeconds: 900,
      }),
    );

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      error: "Muitas tentativas incorretas. Aguarde antes de tentar novamente.",
      lockedUntil: "2026-11-30T19:50:00.000Z",
      retryAfterSeconds: 900,
    });
  });

  it("429 sem o código do bloqueio (limitador de requisições) → mensagem genérica, sem faixa de bloqueio", async () => {
    httpClientMock.mockRejectedValue(new HttpError(429, "Too Many Requests", { statusCode: 429 }));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      error: "Muitas requisições em pouco tempo. Tente novamente em instantes.",
    });
  });

  it("429 do bloqueio mas sem lockedUntil → não inventa prazo", async () => {
    httpClientMock.mockRejectedValue(
      new HttpError(429, "Muitas tentativas", { code: "PASSWORD_CHANGE_LOCKED", retryAfterSeconds: 600 }),
    );

    const result = await voluntaryChangePasswordAction(validInput);

    expect(result).toMatchObject({ ok: false });
    expect(result).not.toHaveProperty("lockedUntil");
  });

  it("422 → campo da nova senha", async () => {
    httpClientMock.mockRejectedValue(new HttpError(422, "A nova senha deve ser diferente da atual"));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      field: "newPassword",
      error: "A nova senha deve ser diferente da atual.",
    });
  });

  it("400 → pede para conferir os campos", async () => {
    httpClientMock.mockRejectedValue(new HttpError(400, "Bad request"));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      error: "Verifique os campos e tente novamente.",
    });
  });

  it("API sem resposta → não diz que a senha ficou igual", async () => {
    httpClientMock.mockRejectedValue(
      Object.assign(new HttpError(504, WRITE_TIMEOUT_MESSAGE), { digest: API_UNAVAILABLE_DIGEST }),
    );

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({ ok: false, error: WRITE_TIMEOUT_MESSAGE });
  });

  it("erro de rede → mensagem genérica", async () => {
    httpClientMock.mockRejectedValue(new Error("fetch failed"));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      error: "Não foi possível alterar a senha. Tente novamente.",
    });
  });

  it("falha na gravação da sessão depois do 200 avisa que a senha FOI alterada", async () => {
    httpClientMock.mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: userResponse,
      revokedSessionsCount: 0,
      changedAt: "2026-11-30T14:30:00.000Z",
    });
    createSessionMock.mockRejectedValue(new Error("cookies"));

    expect(await voluntaryChangePasswordAction(validInput)).toEqual({
      ok: false,
      passwordChanged: true,
      error: "Sua senha foi alterada, mas não conseguimos manter você conectado. Entre novamente com a nova senha.",
    });
  });
});
