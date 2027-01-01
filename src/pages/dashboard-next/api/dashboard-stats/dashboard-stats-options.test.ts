import { expect, it } from "vitest";

import { queryKeys } from "@/shared/api";

import { dashboardStatsOptions } from "./dashboard-stats-options";

it("não divide a chave com a tela antiga, mas é invalidada junto com ela", () => {
  const { queryKey, enabled } = dashboardStatsOptions("event-1");

  expect(queryKey).not.toEqual(queryKeys.dashboard.byEvent("event-1"));
  expect(queryKey.slice(0, queryKeys.dashboard.all.length)).toEqual(queryKeys.dashboard.all);
  expect(enabled).toBe(true);
  expect(dashboardStatsOptions("").enabled).toBe(false);
});
