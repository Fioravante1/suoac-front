import { describe, expect, it } from "vitest";

import {
  BUS_FILTERS,
  OCCUPANCY_DAY_STATUSES,
  calculateOccupancyPercentage,
  countBusFilters,
  countBusesNeeded,
  countEventBuses,
  countFreeSeats,
  filterDayBuses,
  formatEventBusesHint,
  getOccupancySeverity,
  pickInitialOccupancyDayId,
  type BusOccupancy,
  type EventDayOccupancy,
} from "./bus-occupancy";

function buildBus(id: string, occupied: number, capacity = 46): BusOccupancy {
  return { id, number: 1, label: null, capacity, occupiedSeats: Array.from({ length: occupied }, (_, i) => i + 1) };
}

function buildDay(id: string, overrides: Partial<EventDayOccupancy> = {}): EventDayOccupancy {
  return {
    id,
    date: "2026-10-23T00:00:00.000Z",
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:00",
    returnTime: "18:00",
    passengers: 0,
    capacity: 0,
    occupied: 0,
    free: 0,
    withoutSeat: 0,
    buses: [],
    ...overrides,
  };
}

const CANCELLED = { status: OCCUPANCY_DAY_STATUSES.CANCELLED };

describe("pickInitialOccupancyDayId", () => {
  it("abre no primeiro dia não cancelado", () => {
    expect(pickInitialOccupancyDayId([buildDay("a", CANCELLED), buildDay("b"), buildDay("c")])).toBe("b");
  });

  it("abre no primeiro quando todos foram cancelados", () => {
    expect(pickInitialOccupancyDayId([buildDay("a", CANCELLED), buildDay("b", CANCELLED)])).toBe("a");
  });

  it("não escolhe nada sem dias", () => {
    expect(pickInitialOccupancyDayId([])).toBeNull();
  });
});

describe("calculateOccupancyPercentage", () => {
  it("arredonda para baixo: com um lugar livre não é 100%", () => {
    expect(calculateOccupancyPercentage(873, 874)).toBe(99);
    expect(calculateOccupancyPercentage(874, 874)).toBe(100);
  });

  it("vale zero sem lugares", () => {
    expect(calculateOccupancyPercentage(0, 0)).toBe(0);
  });
});

describe("getOccupancySeverity", () => {
  it.each([
    [79, "normal"],
    [80, "warning"],
    [94, "warning"],
    [95, "critical"],
    [100, "critical"],
  ])("classifica %i%% como %s", (percentage, severity) => {
    expect(getOccupancySeverity(percentage)).toBe(severity);
  });
});

describe("filtros dos ônibus", () => {
  const buses = [buildBus("full", 46), buildBus("available", 45), buildBus("empty", 0)];

  it("separa os que têm vagas dos lotados", () => {
    expect(filterDayBuses(buses, BUS_FILTERS.ALL)).toHaveLength(3);
    expect(filterDayBuses(buses, BUS_FILTERS.AVAILABLE).map(({ id }) => id)).toEqual(["available", "empty"]);
    expect(filterDayBuses(buses, BUS_FILTERS.FULL).map(({ id }) => id)).toEqual(["full"]);
  });

  it("conta cada filtro", () => {
    expect(countBusFilters(buses)).toEqual({ all: 3, available: 2, full: 1 });
  });

  it("conta as poltronas livres, nunca abaixo de zero", () => {
    expect(countFreeSeats(buildBus("a", 40))).toBe(6);
    expect(countFreeSeats(buildBus("a", 3, 2))).toBe(0);
  });
});

describe("countBusesNeeded", () => {
  it.each([
    [0, 0],
    [1, 1],
    [46, 1],
    [47, 2],
  ])("para %i pessoas, %i ônibus", (passengers, buses) => {
    expect(countBusesNeeded(passengers)).toBe(buses);
  });
});

describe("resumo dos ônibus do evento", () => {
  it("usa o dia ativo com mais ônibus, sem somar os dias nem contar o cancelado", () => {
    const occupancy = {
      days: [
        buildDay("a", { capacity: 46, buses: [buildBus("1", 0)] }),
        buildDay("b", { capacity: 92, buses: [buildBus("2", 0), buildBus("3", 0)] }),
        buildDay("c", { ...CANCELLED, capacity: 138, buses: [buildBus("4", 0), buildBus("5", 0), buildBus("6", 0)] }),
      ],
    };

    expect(countEventBuses(occupancy)).toBe(2);
    expect(formatEventBusesHint(occupancy)).toBe("2 ônibus · 92 lugares");
    // A lista recebida vem do cache das consultas e não pode ser reordenada.
    expect(occupancy.days.map(({ id }) => id)).toEqual(["a", "b", "c"]);
  });

  it("diz quando não há ônibus", () => {
    expect(countEventBuses({ days: [] })).toBe(0);
    expect(formatEventBusesHint({ days: [buildDay("a")] })).toBe("Nenhum ônibus cadastrado");
  });
});
