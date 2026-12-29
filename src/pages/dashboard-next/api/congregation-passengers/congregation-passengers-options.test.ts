import { expect, it, vi } from "vitest";

import { queryKeys } from "@/shared/api";

import { congregationPassengersOptions } from "./congregation-passengers-options";

vi.mock("./congregation-passengers-query", () => ({ fetchCongregationPassengers: vi.fn() }));

it("separa por congregação, é invalidada com o painel e só consulta com os dois ids", () => {
  const { queryKey, enabled } = congregationPassengersOptions("event-1", "g1");

  expect(queryKey).not.toEqual(congregationPassengersOptions("event-1", "g2").queryKey);
  expect(queryKey.slice(0, queryKeys.dashboard.all.length)).toEqual(queryKeys.dashboard.all);
  expect(enabled).toBe(true);
  expect(congregationPassengersOptions("event-1", "").enabled).toBe(false);
  expect(congregationPassengersOptions("", "g1").enabled).toBe(false);
});
