import { describe, expect, it, vi } from "vitest";

const fetchReadMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: fetchReadMock,
}));

import { eventSelectOptions } from "./event-select-options";

describe("eventSelectOptions", () => {
  it("usa a query key de seleção e lê os eventos do seletor", () => {
    const options = eventSelectOptions("circuit-1");

    expect(options.queryKey).toEqual(["suoac", "events", "select", "circuit-1"]);
    expect(options.enabled).toBe(true);

    options.queryFn();
    expect(fetchReadMock).toHaveBeenCalledWith("/api/circuits/circuit-1/events/selectable");
  });

  it("desabilita a query quando não há circuitId", () => {
    expect(eventSelectOptions("").enabled).toBe(false);
  });
});
