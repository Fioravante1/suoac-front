import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError } from "@/shared/api/http-client";
import { EXPORT_TIMEOUT_MS } from "@/shared/api/request-timeout";
import { SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";

import { proxyFileResponse } from "./proxy-file-response";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), httpClientRaw: vi.fn() }));

vi.mock("@/shared/auth/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api/http-client")>()),
  httpClientRaw: mocks.httpClientRaw,
}));

function proxy() {
  return proxyFileResponse({
    buildPath: ({ circuitId }) => `/circuits/${circuitId}/file`,
    fallbackContentType: "application/pdf",
    fallbackFilename: "lista.pdf",
    failureMessage: "Não foi possível exportar.",
  });
}

describe("proxyFileResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ circuitId: "c1" });
  });

  it("repassa o arquivo e os cabeçalhos, com o prazo de exportação", async () => {
    mocks.httpClientRaw.mockResolvedValue(
      new Response("conteudo", {
        headers: { "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="api.csv"' },
      }),
    );

    const response = await proxy();

    expect(mocks.httpClientRaw).toHaveBeenCalledWith("/circuits/c1/file", { timeoutMs: EXPORT_TIMEOUT_MS });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/csv");
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="api.csv"');
    expect(await response.text()).toBe("conteudo");
  });

  it("usa o tipo e o nome de reserva quando a API não os manda", async () => {
    mocks.httpClientRaw.mockResolvedValue(new Response(new Uint8Array([1])));

    const response = await proxy();

    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="lista.pdf"');
  });

  it("responde 401 sem sessão, sem chamar a API", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await proxy();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ statusCode: 401, message: SESSION_EXPIRED_MESSAGE });
    expect(mocks.httpClientRaw).not.toHaveBeenCalled();
  });

  it.each([
    [JSON.stringify({ message: "Evento sem inscritos" }), "Evento sem inscritos"],
    [JSON.stringify({ message: ["a", "b"] }), "a, b"],
    [JSON.stringify({}), "Não foi possível exportar."],
    ["Bad Gateway", "Bad Gateway"],
    ["", "Não foi possível exportar."],
  ])("normaliza o erro %j e mantém o status", async (body, message) => {
    mocks.httpClientRaw.mockResolvedValue(new Response(body, { status: 422 }));

    const response = await proxy();

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ statusCode: 422, message });
  });

  it("mantém o status do erro lançado pelo cliente HTTP", async () => {
    mocks.httpClientRaw.mockRejectedValue(new HttpError(401, SESSION_EXPIRED_MESSAGE));

    const response = await proxy();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ statusCode: 401, message: SESSION_EXPIRED_MESSAGE });
  });

  it("responde 500 com a mensagem genérica na falha desconhecida", async () => {
    mocks.httpClientRaw.mockRejectedValue(new Error("detalhe interno"));

    const response = await proxy();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ statusCode: 500, message: "Não foi possível exportar." });
  });
});
