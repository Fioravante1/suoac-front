import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const session = vi.hoisted(() => ({
  getSession: vi.fn(),
  getAccessToken: vi.fn(),
  getRefreshToken: vi.fn(),
  deleteSession: vi.fn(),
}));
const refreshSession = vi.hoisted(() => vi.fn());

vi.mock("../session", () => session);
vi.mock("../refresh-session", () => ({ refreshSession }));

import { DEFER_RENEWAL_HEADER, RENEWAL_REQUIRED_CODE } from "../constants";

import { renewSession, type SessionRenewal } from "./renew-session";

function tokenExpiringIn(seconds: number): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() / 1000 + seconds })).toString("base64url");

  return `cabecalho.${payload}.assinatura`;
}

const VALID = tokenExpiringIn(600);
const EXPIRED = tokenExpiringIn(-60);
const PROCEED = { action: "continue", outcome: null, cleanUrl: null };

/** As esperas entre uma tentativa e outra, que aqui passam na hora. */
let waits: number[];

/** Os cookies que o navegador manda na requisição. */
function browserSends(accessToken: string | null, refreshToken: string | null, userId = "user-1"): void {
  session.getSession.mockResolvedValue({ id: userId });
  session.getAccessToken.mockResolvedValue(accessToken);
  session.getRefreshToken.mockResolvedValue(refreshToken);
}

function serverAction(address = "/events?page=2"): NextRequest {
  return new NextRequest(new URL(address, "https://suoac.test"), { method: "POST", headers: { "next-action": "a1" } });
}

function get(address: string): NextRequest {
  return new NextRequest(new URL(address, "https://suoac.test"));
}

/** O endereço para onde o `307` manda o navegador. */
function replayUrl(renewal: SessionRenewal): string {
  if (renewal.action !== "respond") throw new Error("A requisição seguiu, em vez de ser refeita.");

  expect(renewal.response.status).toBe(307);
  expect(renewal.response.headers.get("cache-control")).toBe("no-store");

  return renewal.response.headers.get("location") ?? "";
}

beforeEach(() => {
  vi.resetAllMocks();
  waits = [];
  vi.stubGlobal("setTimeout", (callback: () => void, delay: number) => {
    waits.push(delay);
    callback();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("renewSession", () => {
  it("deixa passar a requisição com o token válido", async () => {
    browserSends(VALID, "r1");

    expect(await renewSession(serverAction())).toEqual(PROCEED);
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it.each([
    ["abertura de página", get("/events")],
    ["action de tela pública", serverAction("/login")],
    ["action de link com token", serverAction("/accept-invitation?token=abc")],
  ])("não renova em %s", async (_case, request) => {
    browserSends(EXPIRED, "r1");

    expect(await renewSession(request)).toEqual(PROCEED);
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it.each([
    ["Server Action", serverAction("/events?page=2"), "/events"],
    ["exportação", get("/api/events/e1/passengers/export?page=2"), "/api/events/e1/passengers/export"],
  ])("renova e manda o navegador refazer a %s, uma vez só", async (_case, request, pathname) => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "renewed", accessToken: VALID });

    const url = new URL(replayUrl(await renewSession(request)));

    expect(url.pathname).toBe(pathname);
    expect(url.searchParams.get("page")).toBe("2");

    // Mesmo que o token novo já pareça vencido (relógio adiantado), a requisição refeita segue.
    const replayed = await renewSession(new NextRequest(url, { method: request.method, headers: request.headers }));

    expect(replayed).toMatchObject({ action: "continue", outcome: null });
    expect(replayed.action === "continue" && replayed.cleanUrl?.search).toBe("?page=2");
    expect(refreshSession).toHaveBeenCalledOnce();
  });

  it("aba recusada segue com os cookies que a outra aba recebeu", async () => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "refused" });
    const url = replayUrl(await renewSession(serverAction()));

    browserSends(VALID, "r2");

    expect(await renewSession(serverAction(url))).toMatchObject({ action: "continue", outcome: null });
    expect(refreshSession).toHaveBeenCalledOnce();
    expect(session.deleteSession).not.toHaveBeenCalled();
  });

  it("sessão encerrada: tenta mais duas vezes sem incomodar a API e desiste", async () => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "refused" });

    const first = replayUrl(await renewSession(serverAction()));
    const second = replayUrl(await renewSession(serverAction(first)));
    const last = await renewSession(serverAction(second));

    expect(last).toMatchObject({ action: "continue", outcome: "ended" });
    expect(refreshSession).toHaveBeenCalledOnce();
    expect(waits).toEqual([300, 1_000]);
  });

  it("não refaz a requisição em nome da conta que entrou na outra aba", async () => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "refused" });
    const url = replayUrl(await renewSession(serverAction()));

    browserSends(VALID, "r9", "user-2");

    expect(await renewSession(serverAction(url))).toMatchObject({ action: "continue", outcome: "other-account" });
  });

  it("API sem resposta: segue avisando, sem encerrar nem repetir", async () => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "unavailable" });

    expect(await renewSession(serverAction())).toMatchObject({ action: "continue", outcome: "unavailable" });
    expect(session.deleteSession).not.toHaveBeenCalled();
  });

  it("sem sessão, não há o que renovar", async () => {
    session.getSession.mockResolvedValue(null);

    expect(await renewSession(serverAction())).toEqual(PROCEED);
  });
});

describe("renewSession na leitura que divide a renovação", () => {
  function deferredRead(address: string): NextRequest {
    return new NextRequest(new URL(address, "https://suoac.test"), { headers: { [DEFER_RENEWAL_HEADER]: "1" } });
  }

  async function readRetryPath(): Promise<string> {
    const renewal = await renewSession(deferredRead("/api/events/e1/passengers?page=2"));
    if (renewal.action !== "respond") throw new Error("A leitura seguiu com o token vencido.");
    const body = await renewal.response.json();

    expect(renewal.response.status).toBe(401);
    expect(renewal.response.headers.get("cache-control")).toBe("no-store");
    expect(body).toMatchObject({ statusCode: 401, code: RENEWAL_REQUIRED_CODE });

    return body.retryPath;
  }

  it("com o token vencido, avisa sem renovar nem expor o token ou a conta", async () => {
    browserSends(EXPIRED, "r1");

    const retryPath = await readRetryPath();

    expect(refreshSession).not.toHaveBeenCalled();
    expect(retryPath).toMatch(/^\/api\/events\/e1\/passengers\?page=2&_renewal=0\.[\w-]{16}$/);
    expect(retryPath).not.toContain("user-1");
  });

  it("com o token válido, segue", async () => {
    browserSends(VALID, "r1");

    expect(await renewSession(deferredRead("/api/users/me"))).toEqual(PROCEED);
  });

  it("a segunda tentativa nunca renova nem é avisada outra vez, mesmo que o token pareça vencido", async () => {
    browserSends(EXPIRED, "r1");
    const retryPath = await readRetryPath();

    expect(await renewSession(deferredRead(retryPath))).toMatchObject({ action: "continue", outcome: null });
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it("a segunda tentativa não lê em nome da conta que entrou na outra aba", async () => {
    browserSends(EXPIRED, "r1");
    const retryPath = await readRetryPath();

    browserSends(VALID, "r9", "user-2");

    expect(await renewSession(get(retryPath))).toMatchObject({ action: "continue", outcome: "other-account" });
  });

  it("o cabeçalho não vale para Server Action", async () => {
    browserSends(EXPIRED, "r1");
    refreshSession.mockResolvedValue({ status: "renewed", accessToken: VALID });
    const request = serverAction();
    request.headers.set(DEFER_RENEWAL_HEADER, "1");

    expect(replayUrl(await renewSession(request))).toContain("/events?page=2&_renewal=0.");
  });
});

describe("renewSession na entrada com sessionExpired", () => {
  const EXPIRED_LOGIN = "/login?sessionExpired=true&returnUrl=%2Fevents%3Fpage%3D2";

  it("devolve à página quando a sessão ainda vale", async () => {
    browserSends(VALID, "r1");
    refreshSession.mockResolvedValue({ status: "renewed", accessToken: VALID });

    expect(replayUrl(await renewSession(get(EXPIRED_LOGIN)))).toBe("https://suoac.test/events?page=2");
  });

  it("devolve à página quando outra aba renovou no meio da conferência", async () => {
    browserSends(VALID, "r1");
    refreshSession.mockResolvedValue({ status: "refused" });
    const url = replayUrl(await renewSession(get(EXPIRED_LOGIN)));

    browserSends(VALID, "r2");

    expect(replayUrl(await renewSession(get(url)))).toBe("https://suoac.test/events?page=2");
  });

  it("apaga os cookies e mostra a entrada quando a sessão acabou mesmo", async () => {
    browserSends(VALID, "r1");
    refreshSession.mockResolvedValue({ status: "refused" });

    const first = replayUrl(await renewSession(get(EXPIRED_LOGIN)));
    const second = replayUrl(await renewSession(get(first)));
    expect(session.deleteSession).not.toHaveBeenCalled();

    expect(replayUrl(await renewSession(get(second)))).toBe(`https://suoac.test${EXPIRED_LOGIN}`);
    expect(session.deleteSession).toHaveBeenCalledOnce();
  });

  it("encerra a sessão que ficou sem o token de renovação, para não voltar em círculo", async () => {
    browserSends(VALID, null);

    expect(await renewSession(get(EXPIRED_LOGIN))).toEqual(PROCEED);
    expect(session.deleteSession).toHaveBeenCalledOnce();
  });

  it("não sai do site pelo returnUrl", async () => {
    browserSends(VALID, "r1");
    refreshSession.mockResolvedValue({ status: "renewed", accessToken: VALID });

    expect(replayUrl(await renewSession(get("/login?sessionExpired=true&returnUrl=//site.example/a")))).toBe(
      "https://suoac.test/dashboard",
    );
  });
});
