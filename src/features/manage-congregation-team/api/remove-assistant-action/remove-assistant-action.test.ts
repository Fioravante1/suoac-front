import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregationTeam: {
      removeAssistant: (congregationId: string) => `/congregations/${congregationId}/team/assistant`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { removeAssistantAction } from "./remove-assistant-action";

describe("removeAssistantAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envia DELETE para remover o assistente", async () => {
    mocks.httpClient.mockResolvedValue(undefined);

    const res = await removeAssistantAction("g1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team/assistant", { method: "DELETE" });
    expect(res).toEqual({ success: true, data: undefined });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(await removeAssistantAction("g1")).toEqual({
      success: false,
      error: "Não foi possível remover o acesso do assistente.",
    });
  });

  it("repassa a recusa da API", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Assistente não encontrado"));

    expect(await removeAssistantAction("g1")).toEqual({ success: false, error: "Assistente não encontrado" });
  });

  it("recusa a congregação vazia sem chamar a API", async () => {
    expect(await removeAssistantAction("")).toEqual({ success: false, error: "Congregação inválida." });
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });
});
