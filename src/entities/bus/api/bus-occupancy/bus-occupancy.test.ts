import { beforeEach, describe, expect, it, vi } from "vitest";

import { eventOccupancyOptions } from "./bus-occupancy-options";
import { fetchEventOccupancy } from "./bus-occupancy-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));

const totals = { passengers: 48, capacity: 46, occupied: 46, free: 0, withoutSeat: 2 };
const schedule = { date: "2026-10-23T00:00:00.000Z", status: "ACTIVE", departureTime: "06:00", returnTime: "18:00" };
const bus = { id: "bus-1", number: 1, label: null, capacity: 46, occupiedSeats: [1, 2] };

describe("ocupação do evento", () => {
  beforeEach(() => vi.clearAllMocks());

  it("busca pela rota do evento e entrega os dias no model", async () => {
    mocks.httpClient.mockResolvedValue({
      days: [{ eventDayId: "day-1", label: "Dia 1", ...schedule, ...totals, buses: [bus] }],
    });

    await expect(eventOccupancyOptions("event-1").queryFn()).resolves.toEqual({
      days: [{ id: "day-1", ...schedule, ...totals, buses: [bus] }],
    });
    expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/occupancy");
  });

  it("tem cache por evento e não consulta sem evento", () => {
    expect(eventOccupancyOptions("event-1").queryKey).not.toEqual(eventOccupancyOptions("event-2").queryKey);
    expect(eventOccupancyOptions("event-1").enabled).toBe(true);
    expect(eventOccupancyOptions("").enabled).toBe(false);
  });

  it("propaga a falha para o bloco tratar", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Falha de rede"));

    await expect(fetchEventOccupancy("event-1")).rejects.toThrow("Falha de rede");
  });
});
