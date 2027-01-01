import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  PASSWORD_CHANGE_REQUIRED_MESSAGE,
  SESSION_EXPIRED_DIGEST,
  SESSION_EXPIRED_MESSAGE,
} from "@/shared/auth/constants";
import type { SessionUser } from "@/shared/auth/session";

import { ApiUnavailableError, HttpError } from "../http-client/http-client";
import { API_UNAVAILABLE_DIGEST, READ_TIMEOUT_MESSAGE } from "../request-timeout";

const getSession = vi.hoisted(() => vi.fn());

vi.mock("@/shared/auth/session", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSession,
}));

import { createReadHandler } from "./create-read-handler";
import { readIdSchema, readPageSchema } from "./read-params";

const EVENT_ID = "40000000-0000-4000-8000-000000000001";
const session = { id: "user-1", circuitId: "circuit-1" } as SessionUser;
const read = vi.fn();
const GET = createReadHandler(z.object({ eventId: readIdSchema, page: readPageSchema }), read);

function call(query = "page=2", eventId = EVENT_ID) {
  return GET(new Request(`https://suoac.com/api/events/x?${query}`), { params: Promise.resolve({ eventId }) });
}

describe("createReadHandler", () => {
  beforeEach(() => {
    getSession.mockResolvedValue(session);
    read.mockResolvedValue({ total: 3 });
  });
  afterEach(() => vi.restoreAllMocks());

  it("entrega os parâmetros validados e a sessão, e proíbe guardar a resposta", async () => {
    const response = await call();

    expect(read).toHaveBeenCalledWith({ eventId: EVENT_ID, page: 2 }, session);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ total: 3 });
  });

  it("responde null quando não há o que devolver", async () => {
    read.mockResolvedValue(undefined);

    expect(await (await call()).json()).toBeNull();
  });

  it("sem sessão responde 401, sem ler nada", async () => {
    getSession.mockResolvedValue(null);

    const response = await call("page=0");

    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      statusCode: 401,
      message: SESSION_EXPIRED_MESSAGE,
      code: SESSION_EXPIRED_DIGEST,
    });
    expect(read).not.toHaveBeenCalled();
  });

  it.each([
    ["identificador que não é um UUID", "page=1", "../users/me"],
    ["página ausente", "", EVENT_ID],
    ["página fora do intervalo", "page=0", EVENT_ID],
  ])("recusa %s com 400, sem ler nada", async (_case, query, eventId) => {
    const response = await call(query, eventId);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ statusCode: 400, message: "Parâmetros inválidos." });
    expect(read).not.toHaveBeenCalled();
  });

  it("descarta parâmetro desconhecido, e a busca não troca o identificador do caminho", async () => {
    await call("page=1&limit=9999&eventId=40000000-0000-4000-8000-000000000099");

    expect(read).toHaveBeenCalledWith({ eventId: EVENT_ID, page: 1 }, session);
  });

  it.each([
    [
      "troca de senha obrigatória",
      new HttpError(403, PASSWORD_CHANGE_REQUIRED_MESSAGE),
      { statusCode: 403, message: PASSWORD_CHANGE_REQUIRED_MESSAGE },
    ],
    [
      "sessão encerrada",
      new HttpError(401, SESSION_EXPIRED_MESSAGE),
      { statusCode: 401, message: SESSION_EXPIRED_MESSAGE, code: SESSION_EXPIRED_DIGEST },
    ],
    [
      "API sem resposta",
      new ApiUnavailableError(504, READ_TIMEOUT_MESSAGE),
      { statusCode: 504, message: READ_TIMEOUT_MESSAGE, code: API_UNAVAILABLE_DIGEST },
    ],
    [
      "limite de tentativas, só com o código do corpo da API",
      new HttpError(429, "Aguarde", { code: "THROTTLED", internal: "x" }),
      { statusCode: 429, message: "Aguarde", code: "THROTTLED" },
    ],
  ])("mantém o status e o motivo: %s", async (_case, error, body) => {
    read.mockRejectedValue(error);

    const response = await call();

    expect(response.status).toBe(body.statusCode);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual(body);
  });

  it("não mostra o detalhe de uma falha inesperada, e a registra no servidor", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new TypeError("connect ECONNREFUSED 10.0.0.1");
    read.mockRejectedValue(error);

    const response = await call();

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("ECONNREFUSED");
    expect(log).toHaveBeenCalledWith(error);
  });
});
