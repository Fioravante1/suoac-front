import { beforeEach, describe, expect, it, vi } from "vitest";

import { passengersWithoutSeatOptions } from "./passengers-without-seat-options";
import { fetchPassengersWithoutSeat } from "./passengers-without-seat-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));

describe("passageiros sem poltrona", () => {
  beforeEach(() => vi.clearAllMocks());

  it("busca a página pedida e entrega o nome da congregação no model", async () => {
    const meta = { total: 21, page: 2, limit: 20, totalPages: 2 };
    const passenger = { eventPassengerId: "ep-1", name: "Ana Souza", registeredAt: "2026-10-02T22:40:00.000Z" };
    mocks.httpClient.mockResolvedValue({
      data: [{ ...passenger, congregation: { id: "c-1", name: "Jardim das Flores" } }],
      meta,
    });

    await expect(fetchPassengersWithoutSeat("event-1", "day-1", 2)).resolves.toEqual({
      data: [{ ...passenger, congregationName: "Jardim das Flores" }],
      meta,
    });
    expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/days/day-1/passengers-without-seat?page=2&limit=20");
  });

  it("tem cache por dia e por página, e não consulta sem dia", () => {
    const { queryKey } = passengersWithoutSeatOptions("event-1", "day-1", 1);

    expect(queryKey).not.toEqual(passengersWithoutSeatOptions("event-1", "day-1", 2).queryKey);
    expect(queryKey).not.toEqual(passengersWithoutSeatOptions("event-1", "day-2", 1).queryKey);
    expect(passengersWithoutSeatOptions("event-1", "", 1).enabled).toBe(false);
  });
});
