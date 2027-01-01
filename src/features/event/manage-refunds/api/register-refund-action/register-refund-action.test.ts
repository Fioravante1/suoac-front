import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    refunds: {
      create: (eventId: string) => `/events/${eventId}/refunds`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { registerRefundAction } from "./register-refund-action";

describe("registerRefundAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("recusa eventId vazio", async () => {
    const result = await registerRefundAction("", {
      congregationId: "g1",
      amount: 50,
      refundedAt: "2026-10-10T12:00:00.000Z",
    });

    expect(result).toEqual({ success: false, error: "Evento inválido." });
  });

  it("envia POST e retorna sucesso", async () => {
    const refund = { id: "r1", amount: "50.00" };
    mocks.httpClient.mockResolvedValue(refund);

    const result = await registerRefundAction("e1", {
      congregationId: "g1",
      amount: 50,
      refundedAt: "2026-10-10T12:00:00.000Z",
    });

    expect(mocks.httpClient).toHaveBeenCalledWith("/events/e1/refunds", {
      method: "POST",
      body: { congregationId: "g1", amount: 50, refundedAt: "2026-10-10T12:00:00.000Z" },
    });
    expect(result).toEqual({ success: true, data: refund });
  });

  it("retorna erro quando o backend falha", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Saldo insuficiente"));

    const result = await registerRefundAction("e1", {
      congregationId: "g1",
      amount: 50,
      refundedAt: "2026-10-10T12:00:00.000Z",
    });

    expect(result).toEqual({ success: false, error: "Saldo insuficiente" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(
      await registerRefundAction("e1", { congregationId: "g1", amount: 50, refundedAt: "2026-10-10T12:00:00.000Z" }),
    ).toEqual({ success: false, error: "Não foi possível registrar a devolução." });
  });

  it.each([
    undefined,
    {},
    { congregationId: "g1", amount: 0, refundedAt: "2026-10-10T12:00:00.000Z" },
    { congregationId: "g1", amount: 10, refundedAt: "" },
  ])("recusa o corpo inválido sem chamar a API: %j", async (payload) => {
    mocks.httpClient.mockClear();

    expect(await registerRefundAction("e1", payload as never)).toEqual({
      success: false,
      error: "Revise os campos destacados e tente novamente.",
    });
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });
});
