// @vitest-environment node
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/auth/session", () => ({ getAccessToken: async () => "token", deleteSession: vi.fn() }));
vi.mock("@/shared/auth/renewal-outcome", () => ({ readRenewalOutcome: async () => null }));

const refreshSession = vi.hoisted(() => vi.fn());
vi.mock("@/shared/auth/refresh-session", () => ({ refreshSession }));

import { API_UNAVAILABLE_DIGEST, READ_TIMEOUT_MESSAGE, WRITE_TIMEOUT_MESSAGE } from "../request-timeout";

import { httpClient, httpClientRaw } from "./http-client";

/** Folga para a requisicao chegar ao servidor com a maquina ocupada: antes disso, o prazo provaria outra coisa. */
const TIMEOUT_MS = 500;

/*
 * Um servidor de verdade, porque o prazo atravessa o `fetch`: um `fetch` simulado provaria so que o
 * `signal` foi passado, e nao que ele interrompe a espera pelo cabecalho e pelo corpo.
 */
let server: Server;
let requests: number;
let respond: (response: ServerResponse) => void;

beforeEach(async () => {
  requests = 0;
  server = createServer((_request, response) => {
    requests += 1;
    respond(response);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("API_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
});

afterEach(() => {
  vi.unstubAllEnvs();
  server.closeAllConnections();
  server.close();
});

function neverRespond() {}

function respondHalfBody(response: ServerResponse) {
  response.writeHead(200, { "Content-Type": "application/json" });
  response.write('{"id":');
}

describe("prazo das chamadas a API", () => {
  it.each([
    ["sem cabecalho", neverRespond],
    ["com o corpo pela metade", respondHalfBody],
  ])("consulta %s → erro dentro do prazo", async (_case, handler) => {
    respond = handler;

    await expect(httpClient("/events", { timeoutMs: TIMEOUT_MS })).rejects.toMatchObject({
      status: 504,
      message: READ_TIMEOUT_MESSAGE,
      digest: API_UNAVAILABLE_DIGEST,
    });
    expect(requests).toBe(1);
  });

  it.each([
    ["httpClient", httpClient],
    ["httpClientRaw", httpClientRaw],
  ])("alteracao pelo %s → diz que nao sabe se salvou, e nao repete", async (_name, request) => {
    respond = neverRespond;

    await expect(request("/payments", { method: "POST", body: {}, timeoutMs: TIMEOUT_MS })).rejects.toMatchObject({
      message: WRITE_TIMEOUT_MESSAGE,
    });
    expect(requests).toBe(1);
  });

  it("download cujo corpo para no meio → a leitura falha em vez de esperar para sempre", async () => {
    respond = respondHalfBody;

    const response = await httpClientRaw("/export.pdf", { timeoutMs: TIMEOUT_MS });

    await expect(response.arrayBuffer()).rejects.toThrow();
  });

  it("renovacao e repeticao dividem o mesmo prazo", async () => {
    const handlers = [(response: ServerResponse) => response.writeHead(401).end("{}"), neverRespond];
    respond = (response) => handlers[requests - 1](response);
    refreshSession.mockResolvedValue({ status: "renewed", accessToken: "novo" });

    await expect(httpClient("/events", { timeoutMs: TIMEOUT_MS })).rejects.toMatchObject({ status: 504 });

    expect(requests).toBe(2);
    expect(refreshSession.mock.calls[0][0]).toMatchObject({ aborted: true });
  });
});
