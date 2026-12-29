import { expect, it, vi } from "vitest";

import { queryKeys } from "@/shared/api";

import { eventOverviewOptions } from "./event-overview-options";

vi.mock("./event-overview-query", () => ({ fetchEventOverview: vi.fn() }));

it("fica sob o prefixo do painel, que as telas invalidam, e só busca com evento", () => {
  const { queryKey, enabled, throwOnError } = eventOverviewOptions("event-1");

  expect(queryKey.slice(0, queryKeys.dashboard.all.length)).toEqual(queryKeys.dashboard.all);
  expect(enabled).toBe(true);
  expect(throwOnError).toBe(false);
  expect(eventOverviewOptions("").enabled).toBe(false);
});
