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
});
