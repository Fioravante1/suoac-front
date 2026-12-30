import { beforeEach, describe, expect, it, vi } from "vitest";

const { httpClientMock, updateSessionUserMock, refreshMock, HttpError } = vi.hoisted(() => {
  class MockHttpError extends Error {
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
    updateSessionUserMock: vi.fn(),
    refreshMock: vi.fn(),
    HttpError: MockHttpError,
  };
});

vi.mock("next/cache", () => ({
  refresh: refreshMock,
}));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { users: { me: "/users/me" } },
  httpClient: httpClientMock,
  HttpError,
}));

vi.mock("@/shared/auth/session", () => ({
  updateSessionUser: updateSessionUserMock,
}));

import type { UserProfile } from "@/entities/user";
import { API_UNAVAILABLE_DIGEST, WRITE_TIMEOUT_MESSAGE } from "@/shared/api/request-timeout";
import { PASSWORD_CHANGE_REQUIRED_MESSAGE, SESSION_EXPIRED_MESSAGE, USER_ROLES } from "@/shared/auth";

import { updateMyProfileAction } from "./update-my-profile-action";

const updatedProfile: UserProfile = {
  id: "user-1",
  name: "Marcos A. Oliveira",
  email: "marcos.oliveira@exemplo.com",
  phone: "19997120045",
  role: USER_ROLES.CIRCUIT_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

describe("updateMyProfileAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateSessionUserMock.mockResolvedValue(true);
  });

  it("envia nome aparado e dígitos do celular, atualiza o cookie da sessão e chama refresh", async () => {
    httpClientMock.mockResolvedValueOnce(updatedProfile);

    const result = await updateMyProfileAction({ name: "  Marcos A. Oliveira  ", phone: "(19) 99712-0045" });

    expect(httpClientMock).toHaveBeenCalledWith("/users/me", {
      method: "PATCH",
      body: { name: "Marcos A. Oliveira", phone: "19997120045" },
    });
    expect(updateSessionUserMock).toHaveBeenCalledWith({
      name: "Marcos A. Oliveira",
      email: "marcos.oliveira@exemplo.com",
    });
    expect(refreshMock).toHaveBeenCalledOnce();
    expect(result).toEqual({ ok: true, profile: updatedProfile });
  });

  it("envia apenas phone quando somente o celular foi alterado", async () => {
    httpClientMock.mockResolvedValueOnce({ ...updatedProfile, phone: null });

    const result = await updateMyProfileAction({ phone: "" });

    expect(httpClientMock).toHaveBeenCalledWith("/users/me", {
      method: "PATCH",
      body: { phone: null },
    });
    expect(result).toEqual({ ok: true, profile: { ...updatedProfile, phone: null } });
  });

  it("cai na faixa genérica em português se a API antiga recusar name com should not exist", async () => {
    httpClientMock.mockRejectedValueOnce(
      new HttpError(400, "property name should not exist", {
        fields: [{ field: "name", message: "property name should not exist" }],
      }),
    );

    const result = await updateMyProfileAction({ name: "Marcos A. Oliveira" });

    expect(result).toEqual({
      ok: false,
      error: "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.",
    });
  });

  it("devolve erros por campo sem chamar a API quando a validação local falha", async () => {
    const result = await updateMyProfileAction({ name: "  ", phone: "(19) 9987" });

    expect(httpClientMock).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: "Informe seu nome.",
      fields: [
        { field: "name", message: "Informe seu nome." },
        { field: "phone", message: "Informe o DDD e o número completo, com 8 ou 9 dígitos." },
      ],
    });
  });

  it("mapeia os campos devolvidos no 400 da API de volta para o formulário", async () => {
    httpClientMock.mockRejectedValueOnce(
      new HttpError(400, "O nome deve ter entre 2 e 150 caracteres.", {
        fields: [
          { field: "name", message: "O nome deve ter entre 2 e 150 caracteres." },
          { field: "phone", message: "O celular deve ter DDD e 8 ou 9 dígitos" },
        ],
      }),
    );

    const result = await updateMyProfileAction({ name: "Marcos", phone: "(19) 99876-5432" });

    expect(result).toEqual({
      ok: false,
      error: "O nome deve ter entre 2 e 150 caracteres.",
      fields: [
        { field: "name", message: "O nome deve ter entre 2 e 150 caracteres." },
        { field: "phone", message: "O celular deve ter DDD e 8 ou 9 dígitos" },
      ],
    });
    expect(updateSessionUserMock).not.toHaveBeenCalled();
  });

  it("propaga erro de sessão expirada em 401 e troca obrigatória em 403", async () => {
    httpClientMock.mockRejectedValueOnce(new HttpError(401, "Unauthorized"));
    expect(await updateMyProfileAction({ name: "Marcos", phone: "" })).toEqual({
      ok: false,
      error: SESSION_EXPIRED_MESSAGE,
    });

    httpClientMock.mockRejectedValueOnce(new HttpError(403, "Forbidden"));
    expect(await updateMyProfileAction({ name: "Marcos", phone: "" })).toEqual({
      ok: false,
      error: PASSWORD_CHANGE_REQUIRED_MESSAGE,
    });
  });

  it("não afirma que nada foi salvo quando a API não respondeu", async () => {
    httpClientMock.mockRejectedValueOnce(
      Object.assign(new HttpError(504, WRITE_TIMEOUT_MESSAGE), { digest: API_UNAVAILABLE_DIGEST }),
    );

    expect(await updateMyProfileAction({ name: "Marcos", phone: "" })).toEqual({
      ok: false,
      error: WRITE_TIMEOUT_MESSAGE,
    });
  });

  it("retorna a mensagem de falha de conexão em erro de rede ou 500", async () => {
    httpClientMock.mockRejectedValueOnce(new Error("fetch failed"));

    expect(await updateMyProfileAction({ name: "Marcos", phone: "" })).toEqual({
      ok: false,
      error: "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.",
    });
  });
});
