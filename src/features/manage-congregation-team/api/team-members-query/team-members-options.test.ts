import { expect, it, vi } from "vitest";

import { queryKeys } from "@/shared/api";

import { teamMembersOptions } from "./team-members-options";

vi.mock("./team-members-query", () => ({ fetchTeamMembers: vi.fn() }));

it("é invalidada com a aba Equipe e só consulta com congregação", () => {
  const { queryKey, enabled } = teamMembersOptions("g1");

  expect(queryKey.slice(0, queryKeys.congregationTeam.all.length)).toEqual(queryKeys.congregationTeam.all);
  expect(queryKey).not.toEqual(queryKeys.congregationTeam.detail("g1"));
  expect(enabled).toBe(true);
  expect(teamMembersOptions("").enabled).toBe(false);
});
