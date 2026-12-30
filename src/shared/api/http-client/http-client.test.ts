import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetAccessToken = vi.fn();
const mockDeleteSession = vi.fn();

vi.mock("@/shared/auth/session", () => ({
  getAccessToken: (...args: unknown[]) => mockGetAccessToken(...args),
  deleteSession: (...args: unknown[]) => mockDeleteSession(...args),
}));

const mockRefreshSession = vi.fn();

vi.mock("@/shared/auth/refresh-session", () => ({
  refreshSession: (...args: unknown[]) => mockRefreshSession(...args),
}));

const mockReadRenewalOutcome = vi.fn();

vi.mock("@/shared/auth/renewal-outcome", () => ({
  readRenewalOutcome: () => mockReadRenewalOutcome(),
}));

import { SESSION_EXPIRED_DIGEST, SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";

import { API_UNAVAILABLE_DIGEST, RENEWAL_UNAVAILABLE_MESSAGE } from "../request-timeout";

import { httpClient, httpClientRaw, HttpError } from "./http-client";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("API_BASE_URL", "https://api.test.com");
  mockGetAccessToken.mockResolvedValue("test-token");
  mockDeleteSession.mockResolvedValue(undefined);
  mockReadRenewalOutcome.mockResolvedValue(null);
});

describe("httpClient", () => {
  it("faz requisicao GET e retorna dados", async () => {
    const data = { id: "1", name: "Test" };
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(data),
    });

    const result = await httpClient("/users/1");

    expect(fetchMock).toHaveBeenCalledWith("https://api.test.com/users/1", {
      method: "GET",
      headers: { Authorization: "Bearer test-token" },
      signal: expect.any(AbortSignal),
    });
    expect(result).toEqual(data);
  });

  it("faz requisicao POST com body JSON", async () => {
    const responseData = { accessToken: "token" };
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(responseData),
    });

    const body = { email: "a@b.com", password: "123456" };
    const result = await httpClient("/auth/login", { method: "POST", body });

    expect(fetchMock).toHaveBeenCalledWith("https://api.test.com/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer test-token" },
      body: JSON.stringify(body),
      signal: expect.any(AbortSignal),
    });
    expect(result).toEqual(responseData);
  });

  it("retorna undefined para resposta 204", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 204,
    });

    const result = await httpClient("/resource/1", { method: "DELETE" });

    expect(result).toBeUndefined();
  });

  it("lanca HttpError para resposta nao-ok com mensagem do backend", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ message: "Bad request" }),
    });

    try {
      await httpClient("/fail", { method: "POST", body: {} });
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(400);
      expect((error as HttpError).message).toBe("Bad request");
    }
  });

  it("expoe o corpo JSON do erro, com o campo e o codigo que a API aponta", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({
      ok: false,
      status: 409,
      json: () => Promise.resolve({ message: "Já existe um dia nesta data", field: "date", code: "DAY_EXISTS" }),
    });

    const error = await httpClient("/fail", { method: "POST", body: {} }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).body).toEqual({
      message: "Já existe um dia nesta data",
      field: "date",
      code: "DAY_EXISTS",
    });
  });

  it("junta com virgula as mensagens quando a API devolve uma lista de erros de validacao", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ message: ["title is too short", "venue is required"] }),
    });

    const error = await httpClient("/fail", { method: "POST", body: {} }).catch((caught: unknown) => caught);

    expect((error as HttpError).message).toBe("title is too short, venue is required");
  });

  it("deixa o corpo indefinido quando a resposta de erro nao e um objeto JSON", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({ ok: false, status: 500, json: () => Promise.resolve(["x"]) });

    const error = await httpClient("/fail").catch((caught: unknown) => caught);

    expect((error as HttpError).body).toBeUndefined();
    expect((error as HttpError).message).toBe("Request failed with status 500");
  });

  it("lanca HttpError com mensagem padrao quando body nao tem message", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("invalid json")),
    });

    try {
      await httpClient("/fail");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(500);
      expect((error as HttpError).message).toBe("Request failed with status 500");
    }
  });

  it("401 com token → refresh → retry 200 → retorna dados", async () => {
    const retryData = { id: "1", name: "Refreshed" };

    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: "Token expired" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(retryData),
      });

    mockRefreshSession.mockResolvedValue({ status: "renewed", accessToken: "new-access-token" });

    const result = await httpClient("/protected");

    expect(mockRefreshSession).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith("https://api.test.com/protected", {
      method: "GET",
      headers: { Authorization: "Bearer new-access-token" },
      signal: expect.any(AbortSignal),
    });
    expect(result).toEqual(retryData);
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 com token → refresh → retry falha → lanca HttpError", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: "Token expired" }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: () => Promise.resolve({ message: "Forbidden" }),
      });

    mockRefreshSession.mockResolvedValue({ status: "renewed", accessToken: "new-access-token" });

    try {
      await httpClient("/protected");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(403);
      expect((error as HttpError).message).toBe("Forbidden");
    }

    expect(mockRefreshSession).toHaveBeenCalledOnce();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 com code de negocio → lanca HttpError com o corpo, sem renovar nem refazer a requisicao", async () => {
    const body = {
      statusCode: 401,
      code: "INVALID_CURRENT_PASSWORD",
      message: "Senha atual incorreta",
      remainingAttempts: 4,
    };
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve(body) });

    await expect(httpClient("/auth/change-password", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 401,
      message: "Senha atual incorreta",
      body,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("junta a lista de mensagens do ValidationPipe numa só mensagem", async () => {
    mockGetAccessToken.mockResolvedValue(null);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ statusCode: 400, message: ["newPassword muito curta", "email invalido"] }),
    });

    await expect(httpClient("/fail", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 400,
      message: "newPassword muito curta, email invalido",
    });
  });

  it("usa a mensagem padrao quando a lista de mensagens vem vazia", async () => {
    mockGetAccessToken.mockResolvedValue(null);
    fetchMock.mockResolvedValue({ ok: false, status: 400, json: () => Promise.resolve({ message: [] }) });

    await expect(httpClient("/fail")).rejects.toMatchObject({ message: "Request failed with status 400" });
  });

  it("401 sem code → refresh → repeticao devolve 401 com code: o corpo chega ao HttpError", async () => {
    const body = { code: "INVALID_CURRENT_PASSWORD", message: "Senha atual incorreta", remainingAttempts: 3 };
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 401, json: () => Promise.resolve({ message: "Unauthorized" }) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: () => Promise.resolve(body) });
    mockRefreshSession.mockResolvedValue({ status: "renewed", accessToken: "new-access-token" });

    await expect(httpClient("/auth/change-password", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 401,
      body,
    });
    expect(mockRefreshSession).toHaveBeenCalledOnce();
  });

  it("guarda o corpo da resposta de erro no HttpError", async () => {
    mockGetAccessToken.mockResolvedValue(null);
    const body = { code: "PASSWORD_CHANGE_LOCKED", message: "Muitas tentativas", retryAfterSeconds: 900 };
    fetchMock.mockResolvedValue({ ok: false, status: 429, json: () => Promise.resolve(body) });

    await expect(httpClient("/fail")).rejects.toMatchObject({ status: 429, body });
  });

  it("401 com token → renovacao recusada → lanca HttpError 401 sem apagar os cookies", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: "Token expired" }),
    });

    mockRefreshSession.mockResolvedValue({ status: "refused" });

    try {
      await httpClient("/protected");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(401);
      expect((error as HttpError).message).toBe(SESSION_EXPIRED_MESSAGE);
    }

    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 sem token → lanca HttpError sem tentar refresh e sem deletar sessao", async () => {
    mockGetAccessToken.mockResolvedValue(null);

    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: "Invalid credentials" }),
    });

    try {
      await httpClient("/auth/login", { method: "POST", body: {} });
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(401);
      expect((error as HttpError).message).toBe("Invalid credentials");
    }

    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("erro nao-401 → lanca HttpError sem tentar refresh e sem deletar sessao", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ message: "Internal server error" }),
    });

    try {
      await httpClient("/fail");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpError);
      expect((error as HttpError).status).toBe(500);
      expect((error as HttpError).message).toBe("Internal server error");
    }

    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("anonymous → nao le a sessao nem envia Authorization", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 });

    await httpClient("/auth/password-reset-verifications", { method: "POST", body: { token: "t" }, anonymous: true });

    expect(mockGetAccessToken).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith("https://api.test.com/auth/password-reset-verifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "t" }),
      signal: expect.any(AbortSignal),
    });
  });

  it("anonymous com 401 → lanca HttpError sem renovar nem mexer em cookie", async () => {
    // O ponto do caso: renovar escreve cookie, e em render de Server Component
    // isso lanca erro de cookie somente-leitura — que nao e `HttpError` e
    // chegaria ao chamador como falha sem veredito.
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: "Unauthorized" }),
    });

    await expect(httpClient("/auth/password-reset-verifications", { anonymous: true })).rejects.toMatchObject({
      status: 401,
      message: "Unauthorized",
    });
    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });
});

describe("httpClientRaw", () => {
  it("sucesso → retorna o Response cru sem fazer parse", async () => {
    const response = { ok: true, status: 200 };
    fetchMock.mockResolvedValue(response);

    const result = await httpClientRaw("/export.pdf");

    expect(result).toBe(response);
  });

  it("erro non-401 (ex.: 422) → retorna o Response cru sem lancar nem refresh", async () => {
    const response = { ok: false, status: 422 };
    fetchMock.mockResolvedValue(response);

    const result = await httpClientRaw("/export.pdf");

    expect(result).toBe(response);
    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 com token → refresh ok → retry e retorna o novo Response", async () => {
    const retry = { ok: true, status: 200 };
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce(retry);
    mockRefreshSession.mockResolvedValue({ status: "renewed", accessToken: "new-access-token" });

    const result = await httpClientRaw("/export.pdf");

    expect(mockRefreshSession).toHaveBeenCalledOnce();
    expect(result).toBe(retry);
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 com token → renovacao recusada → lanca HttpError 401 sem apagar os cookies", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401 });
    mockRefreshSession.mockResolvedValue({ status: "refused" });

    await expect(httpClientRaw("/export.pdf")).rejects.toMatchObject({
      status: 401,
      message: SESSION_EXPIRED_MESSAGE,
    });
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("401 sem token → deleta sessao e lanca HttpError 401", async () => {
    mockGetAccessToken.mockResolvedValue(null);
    fetchMock.mockResolvedValue({ ok: false, status: 401 });

    await expect(httpClientRaw("/export.pdf")).rejects.toBeInstanceOf(HttpError);
    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).toHaveBeenCalledOnce();
  });

  it("anonymous com 401 → retorna o Response cru, sem encerrar sessao nenhuma", async () => {
    // Requisicao anonima nao tem sessao para expirar; o 401 e so mais um status
    // de erro, repassado ao chamador como os demais.
    const response = { ok: false, status: 401 };
    fetchMock.mockResolvedValue(response);

    const result = await httpClientRaw("/public.pdf", { anonymous: true });

    expect(result).toBe(response);
    expect(mockGetAccessToken).not.toHaveBeenCalled();
    expect(mockRefreshSession).not.toHaveBeenCalled();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });
});

describe.each([
  ["httpClient", httpClient],
  ["httpClientRaw", httpClientRaw],
])("%s e a renovacao da sessao", (_name, request) => {
  it("API sem resposta na renovacao → avisa que nada mudou, sem encerrar a sessao", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({}) });
    mockRefreshSession.mockResolvedValue({ status: "unavailable" });

    await expect(request("/payments", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 503,
      message: RENEWAL_UNAVAILABLE_MESSAGE,
      digest: API_UNAVAILABLE_DIGEST,
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it("proxy deu a sessao por encerrada → apaga os cookies e nem chama a API", async () => {
    mockReadRenewalOutcome.mockResolvedValue("ended");

    await expect(request("/protected")).rejects.toMatchObject({ status: 401, digest: SESSION_EXPIRED_DIGEST });
    expect(mockDeleteSession).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("cookies passaram a ser de outra conta → nao chama a API nem apaga a sessao dela", async () => {
    mockReadRenewalOutcome.mockResolvedValue("other-account");

    await expect(request("/protected")).rejects.toMatchObject({ status: 401, message: SESSION_EXPIRED_MESSAGE });
    expect(mockDeleteSession).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxy nao conseguiu renovar → avisa sem chamar a API nem apagar a sessao", async () => {
    mockReadRenewalOutcome.mockResolvedValue("unavailable");

    await expect(request("/protected")).rejects.toMatchObject({ status: 503, message: RENEWAL_UNAVAILABLE_MESSAGE });
    expect(mockDeleteSession).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("anonymous → ignora o resultado da renovacao", async () => {
    mockReadRenewalOutcome.mockResolvedValue("ended");
    fetchMock.mockResolvedValue({ ok: true, status: 204 });

    await request("/public", { anonymous: true });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });
});
