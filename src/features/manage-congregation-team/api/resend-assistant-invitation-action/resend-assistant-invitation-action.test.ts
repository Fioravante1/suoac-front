import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregationTeam: {
      resendInvitation: (congregationId: string) => `/congregations/${congregationId}/team/assistant/invitation/resend`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { resendAssistantInvitationAction } from "./resend-assistant-invitation-action";

describe("resendAssistantInvitationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("recusa congregationId vazio", async () => {
    const res = await resendAssistantInvitationAction("");
    expect(res).toEqual({ success: false, error: "Congregação inválida." });
  });

  it("envia POST e retorna convite atualizado", async () => {
    mocks.httpClient.mockResolvedValue({ id: "inv-1" });
    const res = await resendAssistantInvitationAction("g1");
    expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team/assistant/invitation/resend", {
      method: "POST",
    });
    expect(res).toEqual({ success: true, data: { id: "inv-1" } });
  });

  it("retorna erro quando o backend falha", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Convite expirado"));
    const res = await resendAssistantInvitationAction("g1");
    expect(res).toEqual({ success: false, error: "Convite expirado" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    mocks.httpClient.mockRejectedValue("rede");

    expect(await resendAssistantInvitationAction("g1")).toEqual({
      success: false,
      error: "Não foi possível reenviar o convite.",
    });
  });
});
