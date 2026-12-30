import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  httpClientRaw: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/shared/auth/session", () => ({
  getSession: mocks.getSession,
}));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    refunds: {
      export: (eventId: string, format: "pdf" | "xlsx") => `/events/${eventId}/refunds/export?format=${format}`,
    },
  },
  httpClientRaw: mocks.httpClientRaw,
  HttpError: class HttpError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
}));

import { exportRefundsResponse } from "./export-refunds-response";

describe("exportRefundsResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna 400 para formato inválido", async () => {
    const res = await exportRefundsResponse({ eventId: "e1", format: "csv" });

    expect(res.status).toBe(400);
    expect(mocks.getSession).not.toHaveBeenCalled();
  });

  it("retorna 401 quando não há sessão", async () => {
    mocks.getSession.mockResolvedValue(null);

    const res = await exportRefundsResponse({ eventId: "e1", format: "xlsx" });

    expect(res.status).toBe(401);
  });

  it("repassa o binário e headers em caso de sucesso", async () => {
    mocks.getSession.mockResolvedValue({ circuitId: "c1" });
    mocks.httpClientRaw.mockResolvedValue(
      new Response("binary-xlsx", {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="devolucoes-e1.xlsx"',
        },
      }),
    );

    const res = await exportRefundsResponse({ eventId: "e1" });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="devolucoes-e1.xlsx"');
    expect(mocks.httpClientRaw).toHaveBeenCalledWith("/events/e1/refunds/export?format=xlsx", { timeoutMs: 60_000 });
  });

  it("normaliza erro JSON do backend", async () => {
    mocks.getSession.mockResolvedValue({ circuitId: "c1" });
    mocks.httpClientRaw.mockResolvedValue(
      new Response(JSON.stringify({ message: "Evento não cancelado" }), { status: 422 }),
    );

    const res = await exportRefundsResponse({ eventId: "e1", format: "pdf" });

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ statusCode: 422, message: "Evento não cancelado" });
  });
});
