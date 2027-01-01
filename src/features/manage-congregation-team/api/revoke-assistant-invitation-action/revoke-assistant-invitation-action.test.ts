import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregationTeam: {
      revokeInvitation: (congregationId: string) => `/congregations/${congregationId}/team/assistant/invitation`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { revokeAssistantInvitationAction } from "./revoke-assistant-invitation-action";

describe("revokeAssistantInvitationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("recusa congregationId vazio", async () => {
    const res = await revokeAssistantInvitationAction("");
    expect(res).toEqual({ success: false, error: "Congregação inválida." });
  });

  it("envia DELETE e retorna sucesso", async () => {
    mocks.httpClient.mockResolvedValue(undefined);
    const res = await revokeAssistantInvitationAction("g1");
    expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team/assistant/invitation", { method: "DELETE" });
    expect(res).toEqual({ success: true, data: undefined });
  });

  it("retorna erro quando o backend falha", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Nenhum convite pendente"));
    const res = await revokeAssistantInvitationAction("g1");
    expect(res).toEqual({ success: false, error: "Nenhum convite pendente" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(await revokeAssistantInvitationAction("g1")).toEqual({
      success: false,
      error: "Não foi possível cancelar o convite.",
    });
  });
});
