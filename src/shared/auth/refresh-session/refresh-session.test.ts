import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetRefreshToken = vi.fn();
const mockCreateSession = vi.fn();

vi.mock("../session", () => ({
  getRefreshToken: (...args: unknown[]) => mockGetRefreshToken(...args),
  createSession: (...args: unknown[]) => mockCreateSession(...args),
  toSessionLifetime: (response: { extendedSession?: boolean; refreshExpiresIn?: number }) => ({
    extended: response.extendedSession === true,
    refreshExpiresIn: response.refreshExpiresIn ?? 604800,
  }),
}));

import { refreshSession } from "./refresh-session";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const testUser = {
  id: "user-1",
  name: "Test User",
  email: "test@suoac.dev",
  role: "CIRCUIT_COORDINATOR",
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("API_BASE_URL", "https://api.test.com");
});

describe("refreshSession", () => {
  it("devolve o novo access token quando refresh retorna 200", async () => {
    mockGetRefreshToken.mockResolvedValue("refresh-token-123");

    const responseData = {
      accessToken: "new-access-token",
      refreshToken: "new-refresh-token",
      user: testUser,
    };

    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(responseData),
    });

    const result = await refreshSession();

    expect(result).toEqual({ status: "renewed", accessToken: "new-access-token" });
    expect(fetchMock).toHaveBeenCalledWith("https://api.test.com/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: "refresh-token-123" }),
      signal: expect.any(AbortSignal),
    });
    expect(mockCreateSession).toHaveBeenCalledWith("new-access-token", "new-refresh-token", testUser, {
      extended: false,
      refreshExpiresIn: 604800,
    });
  });

  it("devolve refused quando nao ha refresh token", async () => {
    mockGetRefreshToken.mockResolvedValue(null);

    const result = await refreshSession();

    expect(result).toEqual({ status: "refused" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("devolve refused quando backend retorna 401", async () => {
    mockGetRefreshToken.mockResolvedValue("expired-refresh-token");

    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
    });

    const result = await refreshSession();

    expect(result).toEqual({ status: "refused" });
    expect(mockCreateSession).not.toHaveBeenCalled();
  });

  it("devolve unavailable quando fetch lanca excecao", async () => {
    mockGetRefreshToken.mockResolvedValue("refresh-token-123");

    fetchMock.mockRejectedValue(new Error("Network error"));

    const result = await refreshSession();

    expect(result).toEqual({ status: "unavailable" });
  });

  it("devolve unavailable quando API_BASE_URL nao esta configurada", async () => {
    vi.stubEnv("API_BASE_URL", "");
    mockGetRefreshToken.mockResolvedValue("refresh-token-123");

    const result = await refreshSession();

    expect(result).toEqual({ status: "unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([500, 503, 429])("nao confunde %i da API com sessao encerrada", async (status) => {
    mockGetRefreshToken.mockResolvedValue("refresh-token-123");
    fetchMock.mockResolvedValue({ ok: false, status });

    expect(await refreshSession()).toEqual({ status: "unavailable" });
  });

  it("obedece ao prazo de quem chamou", async () => {
    mockGetRefreshToken.mockResolvedValue("refresh-token-123");
    fetchMock.mockImplementation((_url: string, { signal }: RequestInit) => Promise.reject(signal?.reason));

    expect(await refreshSession(AbortSignal.abort())).toEqual({ status: "unavailable" });
  });
});
