import { expect, it, vi } from "vitest";

import { fetchTeamMembers } from "./team-members-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  httpClient: mocks.httpClient,
}));

it("busca quem cuida da congregação", async () => {
  const members = [{ id: "ana", name: "Ana Souza", role: "CONGREGATION_COORDINATOR" }];
  mocks.httpClient.mockResolvedValue({ members });

  await expect(fetchTeamMembers("g1")).resolves.toEqual(members);
  expect(mocks.httpClient).toHaveBeenCalledWith("/congregations/g1/team/members");
});
