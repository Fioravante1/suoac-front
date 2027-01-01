import { expect, it } from "vitest";

import { queryKeys } from "@/shared/api";

import { congregationDashboardOptions } from "./congregation-dashboard-options";

it("separa por congregação, é invalidada com o painel e só consulta com os dois ids", () => {
  const { queryKey, enabled } = congregationDashboardOptions("event-1", "g1");

  expect(queryKey).not.toEqual(congregationDashboardOptions("event-1", "g2").queryKey);
  expect(queryKey.slice(0, queryKeys.dashboard.all.length)).toEqual(queryKeys.dashboard.all);
  expect(enabled).toBe(true);
  expect(congregationDashboardOptions("event-1", "").enabled).toBe(false);
  expect(congregationDashboardOptions("", "g1").enabled).toBe(false);
});
