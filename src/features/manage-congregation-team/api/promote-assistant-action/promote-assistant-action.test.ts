import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregationTeam: {
      promoteAssistant: (congregationId: string) => `/congregations/${congregationId}/team/assistant`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { promoteAssistantAction } from "./promote-assistant-action";

describe("promoteAssistantAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envia POST com os dados do assistente", async () => {
    mocks.httpClient.mockResolvedValue({ id: "inv-1" });

    const res = await promoteAssistantAction("g1", { name: "Paulo", email: "paulo@email.com" });

    expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team/assistant", {
      method: "POST",
      body: { name: "Paulo", email: "paulo@email.com" },
    });
    expect(res).toEqual({ success: true, data: { id: "inv-1" } });
  });

  it("retorna erro quando o backend recusa", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Já existe um assistente ativo"));

    const res = await promoteAssistantAction("g1", { name: "Paulo", email: "paulo@email.com" });

    expect(res).toEqual({ success: false, error: "Já existe um assistente ativo" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(await promoteAssistantAction("g1", { name: "Paulo", email: "paulo@email.com" })).toEqual({
      success: false,
      error: "Não foi possível enviar o convite ao assistente.",
    });
  });

  it("recusa a congregação vazia sem chamar a API", async () => {
    expect(await promoteAssistantAction("", { name: "Paulo", email: "paulo@email.com" })).toEqual({
      success: false,
      error: "Congregação inválida.",
    });
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });

  it.each([undefined, { name: "P", email: "paulo@email.com" }, { name: "Paulo", email: "paulo" }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      mocks.httpClient.mockClear();

      expect(await promoteAssistantAction("g1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(mocks.httpClient).not.toHaveBeenCalled();
    },
  );
});
