import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    refunds: {
      delete: (id: string) => `/refunds/${id}`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { deleteRefundAction } from "./delete-refund-action";

describe("deleteRefundAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("recusa refundId vazio", async () => {
    const result = await deleteRefundAction("");

    expect(result).toEqual({ success: false, error: "Devolução inválida." });
  });

  it("envia DELETE e retorna sucesso", async () => {
    mocks.httpClient.mockResolvedValue(undefined);

    const result = await deleteRefundAction("r1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/refunds/r1", { method: "DELETE" });
    expect(result).toEqual({ success: true, data: undefined });
  });

  it("retorna erro quando o backend falha", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Não encontrado"));

    const result = await deleteRefundAction("r1");

    expect(result).toEqual({ success: false, error: "Não encontrado" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(await deleteRefundAction("r1")).toEqual({ success: false, error: "Não foi possível estornar a devolução." });
  });
});
