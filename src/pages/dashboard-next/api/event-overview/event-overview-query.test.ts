import { expect, it, vi } from "vitest";

import { fetchEventOverview } from "./event-overview-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  httpClient: mocks.httpClient,
}));

it("busca a visão geral do evento e adapta as congregações", async () => {
  const alert = { type: "PENDING_PAYMENTS", severity: "warning", count: 2, amount: "240.00" };
  mocks.httpClient.mockResolvedValue({
    congregations: [
      {
        congregationId: "c-1",
        name: "Taquaral",
        passengers: 4,
        totalExpected: "480.00",
        totalReceived: "240.00",
        paidPercentage: 50,
        listStatus: "PENDING",
      },
    ],
    alerts: [alert],
  });

  await expect(fetchEventOverview("event-1")).resolves.toEqual({
    congregations: [{ id: "c-1", name: "Taquaral", passengers: 4, paidPercentage: 50, listStatus: "PENDING" }],
    alerts: [alert],
  });
  expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/overview");
});
