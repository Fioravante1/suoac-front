import { expect, it, vi } from "vitest";

import { fetchCongregationPassengers } from "./congregation-passengers-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  httpClient: mocks.httpClient,
}));

it("busca os primeiros da congregação e não repassa RG nem telefone", async () => {
  mocks.httpClient.mockResolvedValue({
    data: [
      {
        id: "ep-1",
        passenger: { id: "p-1", name: "Bruno Carvalho", rg: "123456789", phone: "19999990000" },
        days: [{ id: "epd-1", eventDayId: "friday", date: "2026-10-23", label: "Dia 1" }],
        totalAmount: "40.00",
        paidAmount: "0.00",
        paymentStatus: "PENDING",
      },
    ],
    meta: { total: 64, page: 1, limit: 6, totalPages: 11 },
  });

  const result = await fetchCongregationPassengers("event-1", "g1");

  expect(result).toEqual({
    total: 64,
    passengers: [
      {
        id: "ep-1",
        name: "Bruno Carvalho",
        days: [{ id: "friday", date: "2026-10-23" }],
        totalAmount: "40.00",
        paidAmount: "0.00",
        paymentStatus: "PENDING",
      },
    ],
  });
  expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/passengers?page=1&limit=6&congregationId=g1");
});
