import { expect, it, vi } from "vitest";

import { fetchDashboardStats } from "./dashboard-stats-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  httpClient: mocks.httpClient,
}));

it("busca os totais do evento inteiro e descarta o resto da resposta", async () => {
  const stats = { totalPassengers: 42, totalExpected: "5040.00", totalReceived: "1680.00" };
  mocks.httpClient.mockResolvedValue({ stats: { ...stats, totalPending: "3360.00" }, congregations: [] });

  await expect(fetchDashboardStats("event-1")).resolves.toEqual(stats);
  expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/dashboard");
});
