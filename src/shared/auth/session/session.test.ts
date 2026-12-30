import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockSet = vi.fn();
const mockGet = vi.fn();
const mockDelete = vi.fn();
const mockHas = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(() =>
    Promise.resolve({
      set: mockSet,
      get: mockGet,
      delete: mockDelete,
      has: mockHas,
    }),
  ),
}));

// Assinatura mockada de forma determinística: `signed(<payload>)` representa o token
// gravado no cookie; `unsignSession` reverte apenas tokens nesse formato.
vi.mock("./session-signature", () => ({
  signSession: vi.fn((payload: string) => Promise.resolve(`signed(${payload})`)),
  unsignSession: vi.fn((token: string) =>
    Promise.resolve(token.startsWith("signed(") && token.endsWith(")") ? token.slice(7, -1) : null),
  ),
}));

import {
  createSession,
  getSession,
  updateSessionUser,
  getAccessToken,
  getRefreshToken,
  deleteSession,
  hasSession,
  toSessionLifetime,
} from "./session";
import type { SessionUser } from "./session";

const testUser: SessionUser = {
  id: "user-1",
  name: "Coordenador de Circuito",
  email: "coord@suoac.dev",
  role: "CIRCUIT_COORDINATOR",
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createSession", () => {
  it("seta os cookies com os valores corretos", async () => {
    await createSession("access-token-123", "refresh-token-456", testUser);

    expect(mockSet).toHaveBeenCalledTimes(4);

    expect(mockSet).toHaveBeenCalledWith(
      "suoac-access-token",
      "access-token-123",
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }),
    );

    expect(mockSet).toHaveBeenCalledWith(
      "suoac-refresh-token",
      "refresh-token-456",
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }),
    );

    expect(mockSet).toHaveBeenCalledWith(
      "suoac-user",
      `signed(${JSON.stringify(testUser)})`,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }),
    );
  });
});

describe("createSession — duração", () => {
  function maxAgesOfCookies(): unknown[] {
    return mockSet.mock.calls.map(([, , options]) => (options as { maxAge?: number }).maxAge);
  }

  it("grava cookies de sessão, sem maxAge, no modo padrão: somem ao fechar o navegador", async () => {
    await createSession("a", "r", testUser);

    expect(maxAgesOfCookies()).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("grava os cookies com o tempo informado pelo backend na sessão estendida", async () => {
    await createSession("a", "r", testUser, { extended: true, refreshExpiresIn: 2592000 });

    expect(maxAgesOfCookies()).toEqual([2592000, 2592000, 2592000, 2592000]);
  });
});

describe("toSessionLifetime", () => {
  it("lê a sessão estendida da resposta do backend", () => {
    expect(toSessionLifetime({ extendedSession: true, refreshExpiresIn: 2592000 })).toEqual({
      extended: true,
      refreshExpiresIn: 2592000,
    });
  });

  it.each([
    ["resposta sem os campos", {}],
    ["extendedSession falso", { extendedSession: false, refreshExpiresIn: 604800 }],
    ["tempo ausente", { extendedSession: true }],
    ["tempo inválido", { extendedSession: true, refreshExpiresIn: 0 }],
  ])("cai na sessão padrão com %s", (_caso, response) => {
    expect(toSessionLifetime(response).extended).toBe(false);
  });
});

describe("getSession", () => {
  it("retorna usuario quando o cookie tem assinatura valida", async () => {
    mockGet.mockReturnValue({ value: `signed(${JSON.stringify(testUser)})` });

    const session = await getSession();

    expect(mockGet).toHaveBeenCalledWith("suoac-user");
    expect(session).toEqual(testUser);
  });

  it("retorna null quando cookie nao existe", async () => {
    mockGet.mockReturnValue(undefined);

    const session = await getSession();

    expect(session).toBeNull();
  });

  it("retorna null quando a assinatura do cookie e invalida (adulterado)", async () => {
    mockGet.mockReturnValue({ value: JSON.stringify(testUser) });

    const session = await getSession();

    expect(session).toBeNull();
  });

  it("retorna null quando o payload assinado tem JSON invalido", async () => {
    mockGet.mockReturnValue({ value: "signed(invalid-json)" });

    const session = await getSession();

    expect(session).toBeNull();
  });

  it("remove o metadado interno sessionExpiresAt ao devolver o usuario da sessao", async () => {
    mockGet.mockReturnValue({
      value: `signed(${JSON.stringify({ ...testUser, sessionExpiresAt: Date.now() + 60_000 })})`,
    });

    const session = await getSession();

    expect(session).toEqual(testUser);
  });
});

describe("updateSessionUser", () => {
  it("atualiza o nome em sessao padrao mantendo o cookie de sessao sem maxAge", async () => {
    mockGet.mockImplementation((name: string) => {
      if (name === "suoac-user") return { value: `signed(${JSON.stringify(testUser)})` };
      return undefined;
    });

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira" });

    expect(updated).toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      "suoac-user",
      `signed(${JSON.stringify({ ...testUser, name: "Marcos A. Oliveira" })})`,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }),
    );
    expect((mockSet.mock.calls[0][2] as { maxAge?: number }).maxAge).toBeUndefined();
  });

  it("preserva o tempo restante em sessao estendida com sessionExpiresAt gravado", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00.000Z"));
    const expiresAt = Date.now() + 10_000 * 1000;

    mockGet.mockImplementation((name: string) => {
      if (name === "suoac-user") {
        return { value: `signed(${JSON.stringify({ ...testUser, sessionExpiresAt: expiresAt })})` };
      }
      return undefined;
    });

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira" });
    vi.useRealTimers();

    expect(updated).toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      "suoac-user",
      `signed(${JSON.stringify({ ...testUser, name: "Marcos A. Oliveira", sessionExpiresAt: expiresAt })})`,
      expect.objectContaining({ maxAge: 10_000 }),
    );
  });

  it("preserva a persistencia de sessao estendida antiga lendo extended do access token", async () => {
    const jwtPayload = Buffer.from(JSON.stringify({ sub: "user-1", extended: true })).toString("base64url");
    mockGet.mockImplementation((name: string) => {
      if (name === "suoac-user") return { value: `signed(${JSON.stringify(testUser)})` };
      if (name === "suoac-access-token") return { value: `header.${jwtPayload}.sig` };
      return undefined;
    });

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira" });

    expect(updated).toBe(true);
    expect((mockSet.mock.calls[0][2] as { maxAge?: number }).maxAge).toBe(30 * 24 * 60 * 60);
  });

  it("clampa maxAge em 1 segundo quando sessionExpiresAt ja venceu", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00.000Z"));
    const expiredAt = Date.now() - 5_000;

    mockGet.mockImplementation((name: string) => {
      if (name === "suoac-user") {
        return { value: `signed(${JSON.stringify({ ...testUser, sessionExpiresAt: expiredAt })})` };
      }
      return undefined;
    });

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira" });
    vi.useRealTimers();

    expect(updated).toBe(true);
    expect((mockSet.mock.calls[0][2] as { maxAge?: number }).maxAge).toBe(1);
  });

  it.each([
    [
      "extended false",
      `header.${Buffer.from(JSON.stringify({ sub: "user-1", extended: false })).toString("base64url")}.sig`,
    ],
    ["token malformado", "token-invalido"],
  ])("mantem cookie de sessao sem maxAge quando access token tem %s", async (_caso, token) => {
    mockGet.mockImplementation((name: string) => {
      if (name === "suoac-user") return { value: `signed(${JSON.stringify(testUser)})` };
      if (name === "suoac-access-token") return { value: token };
      return undefined;
    });

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira", email: undefined });

    expect(updated).toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      "suoac-user",
      `signed(${JSON.stringify({ ...testUser, name: "Marcos A. Oliveira" })})`,
      expect.any(Object),
    );
    expect((mockSet.mock.calls[0][2] as { maxAge?: number }).maxAge).toBeUndefined();
  });

  it("retorna false sem gravar cookie quando nao ha sessao valida", async () => {
    mockGet.mockReturnValue(undefined);

    const updated = await updateSessionUser({ name: "Marcos A. Oliveira" });

    expect(updated).toBe(false);
    expect(mockSet).not.toHaveBeenCalled();
  });
});

describe("getAccessToken", () => {
  it("retorna token quando cookie existe", async () => {
    mockGet.mockReturnValue({ value: "access-token-123" });

    const token = await getAccessToken();

    expect(mockGet).toHaveBeenCalledWith("suoac-access-token");
    expect(token).toBe("access-token-123");
  });

  it("retorna null quando cookie nao existe", async () => {
    mockGet.mockReturnValue(undefined);

    const token = await getAccessToken();

    expect(token).toBeNull();
  });
});

describe("getRefreshToken", () => {
  it("retorna token quando cookie existe", async () => {
    mockGet.mockReturnValue({ value: "refresh-token-456" });

    const token = await getRefreshToken();

    expect(mockGet).toHaveBeenCalledWith("suoac-refresh-token");
    expect(token).toBe("refresh-token-456");
  });

  it("retorna null quando cookie nao existe", async () => {
    mockGet.mockReturnValue(undefined);

    const token = await getRefreshToken();

    expect(token).toBeNull();
  });
});

describe("cookie da conta", () => {
  it("é o único legível no navegador, só com o id e com a duração da sessão", async () => {
    await createSession("access", "refresh", testUser, { extended: true, refreshExpiresIn: 100 });

    const readable = mockSet.mock.calls.filter(([, , options]) => options.httpOnly !== true);

    expect(readable).toEqual([
      ["suoac-account", "user-1", expect.objectContaining({ httpOnly: false, sameSite: "lax", maxAge: 100 })],
    ]);
  });
});

describe("deleteSession", () => {
  it("limpa os cookies", async () => {
    await deleteSession();

    expect(mockDelete).toHaveBeenCalledTimes(4);
    expect(mockDelete).toHaveBeenCalledWith("suoac-access-token");
    expect(mockDelete).toHaveBeenCalledWith("suoac-refresh-token");
    expect(mockDelete).toHaveBeenCalledWith("suoac-user");
    expect(mockDelete).toHaveBeenCalledWith("suoac-account");
  });
});

describe("hasSession", () => {
  it("retorna true quando access token existe", async () => {
    mockHas.mockReturnValue(true);

    const result = await hasSession();

    expect(mockHas).toHaveBeenCalledWith("suoac-access-token");
    expect(result).toBe(true);
  });

  it("retorna false quando access token nao existe", async () => {
    mockHas.mockReturnValue(false);

    const result = await hasSession();

    expect(result).toBe(false);
  });
});
