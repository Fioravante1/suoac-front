import { beforeEach, describe, expect, it, vi } from "vitest";

import { busPassengersOptions } from "./bus-passengers-options";
import { fetchBusPassengers } from "./bus-passengers-query";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));

const bus = { id: "bus-3", number: 3, label: null, capacity: 46 };
const schedule = { date: "2026-10-23T00:00:00.000Z", departureTime: "06:30", returnTime: "18:30" };
const passenger = {
  eventPassengerId: "ep-1",
  seatNumber: 14,
  name: "Lúcia Ferreira",
  rg: "93.127.498-6",
  paymentStatus: "PARTIAL",
  eventDayIds: ["day-1", "day-2"],
};

describe("passageiros do ônibus", () => {
  beforeEach(() => vi.clearAllMocks());

  it("busca pela rota do ônibus e entrega o embarque no model", async () => {
    mocks.httpClient.mockResolvedValue({
      bus,
      day: { eventDayId: "day-1", label: "Dia 1", ...schedule },
      passengers: [{ ...passenger, congregation: { id: "c-1", name: "Jardim Paulista" } }],
    });

    await expect(busPassengersOptions("bus-3").queryFn()).resolves.toEqual({
      bus,
      day: { id: "day-1", ...schedule },
      passengers: [{ ...passenger, congregationName: "Jardim Paulista" }],
    });
    expect(mocks.httpClient).toHaveBeenCalledWith("/buses/bus-3/passengers");
  });

  it("tem cache por ônibus e não consulta sem ônibus", () => {
    expect(busPassengersOptions("bus-1").queryKey).not.toEqual(busPassengersOptions("bus-2").queryKey);
    expect(busPassengersOptions("bus-1").enabled).toBe(true);
    expect(busPassengersOptions("").enabled).toBe(false);
  });

  it("propaga a falha para a tela tratar", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Ônibus não encontrado"));

    await expect(fetchBusPassengers("bus-3")).rejects.toThrow("Ônibus não encontrado");
  });
});
