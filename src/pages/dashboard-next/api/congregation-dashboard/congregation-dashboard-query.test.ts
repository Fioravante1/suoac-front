import { expect, it, vi } from "vitest";

import { fetchCongregationDashboard } from "./congregation-dashboard-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  httpClient: mocks.httpClient,
}));

const STATS = { totalPassengers: 2, totalExpected: "80.00", totalReceived: "80.00", totalPending: "0.00" };

it("pede a congregação informada e junta os dias, sem os cancelados", async () => {
  mocks.httpClient.mockResolvedValue({
    event: {
      days: [
        { id: "friday", date: "2026-10-23", status: "ACTIVE", freeSeats: 0 },
        { id: "saturday", date: "2026-10-24", status: "CANCELLED", freeSeats: null },
        { id: "sunday", date: "2026-10-25", status: "ACTIVE", freeSeats: null },
      ],
    },
    stats: STATS,
    totalPendingPassengers: 1,
    totalOutstanding: "40.00",
    passengersByDay: [
      { eventDayId: "friday", totalPassengers: 2, freeSeats: 0 },
      { eventDayId: "saturday", totalPassengers: 1, freeSeats: null },
      { eventDayId: "sunday", totalPassengers: 0, freeSeats: null },
    ],
    pendingPassengers: [{ passengerName: "Bruno" }],
  });

  await expect(fetchCongregationDashboard("event-1", "g1")).resolves.toEqual({
    totalPassengers: 2,
    totalExpected: "80.00",
    totalOutstanding: "40.00",
    pendingPassengers: 1,
    days: [
      { id: "friday", date: "2026-10-23", passengers: 2, freeSeats: 0 },
      { id: "sunday", date: "2026-10-25", passengers: 0, freeSeats: null },
    ],
  });
  expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/dashboard?congregationId=g1");
});

it("lê os lugares do evento de um dia, que não tem quebra por dia", async () => {
  mocks.httpClient.mockResolvedValue({
    event: { days: [{ id: "saturday", date: "2026-10-24", status: "ACTIVE", freeSeats: 24 }] },
    stats: STATS,
    totalPendingPassengers: 0,
    totalOutstanding: "0.00",
    passengersByDay: [],
  });

  const { days } = await fetchCongregationDashboard("event-1", "g1");

  expect(days).toEqual([{ id: "saturday", date: "2026-10-24", passengers: null, freeSeats: 24 }]);
});
