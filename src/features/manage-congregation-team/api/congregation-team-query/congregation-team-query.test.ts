import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregationTeam: {
      detail: (congregationId: string) => `/congregations/${congregationId}/team`,
    },
  },
  httpClient: mocks.httpClient,
}));

import { fetchCongregationTeam } from "./congregation-team-query";

describe("fetchCongregationTeam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("busca os dados da equipe da congregação", async () => {
    mocks.httpClient.mockResolvedValue({ congregation: { id: "g1" } });

    await fetchCongregationTeam("g1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team");
  });
});
