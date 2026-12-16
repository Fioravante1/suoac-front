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
});
