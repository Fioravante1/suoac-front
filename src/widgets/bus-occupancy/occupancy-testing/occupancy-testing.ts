import {
  BUS_DEFAULT_CAPACITY,
  OCCUPANCY_DAY_STATUSES,
  type BusOccupancy,
  type EventDayOccupancy,
} from "@/entities/bus";

/** Ônibus com as primeiras `occupied` poltronas ocupadas. */
export function buildBus(number: number, occupied: number, capacity = BUS_DEFAULT_CAPACITY): BusOccupancy {
  return {
    id: `bus-${number}`,
    number,
    label: null,
    capacity,
    occupiedSeats: Array.from({ length: occupied }, (_, index) => index + 1),
  };
}

/** Dia com os totais derivados dos ônibus. Sem nada informado, é uma sexta-feira ativa e sem ônibus. */
export function buildDay(overrides: Partial<EventDayOccupancy> = {}): EventDayOccupancy {
  const buses = overrides.buses ?? [];
  const capacity = buses.reduce((total, bus) => total + bus.capacity, 0);
  const occupied = buses.reduce((total, bus) => total + bus.occupiedSeats.length, 0);
  const withoutSeat = overrides.withoutSeat ?? 0;

  return {
    id: "friday",
    date: "2026-10-23T00:00:00.000Z",
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:00",
    returnTime: "18:00",
    passengers: occupied + withoutSeat,
    capacity,
    occupied,
    free: capacity - occupied,
    withoutSeat,
    buses,
    ...overrides,
  };
}

/** Seis ônibus na sexta: quatro lotados, o 5 com 40 e o 6 com 10 ocupadas. */
export const FRIDAY = buildDay({
  buses: [buildBus(1, 46), buildBus(2, 46), buildBus(3, 46), buildBus(4, 46), buildBus(5, 40), buildBus(6, 10)],
});

/** Dois ônibus lotados no sábado e doze pessoas sem poltrona. */
export const SATURDAY = buildDay({
  id: "saturday",
  date: "2026-10-24T00:00:00.000Z",
  withoutSeat: 12,
  buses: [buildBus(1, 46), buildBus(2, 46)],
});

/** Domingo ainda sem ônibus, com cem inscritos. */
export const SUNDAY = buildDay({ id: "sunday", date: "2026-10-25T00:00:00.000Z", withoutSeat: 100 });
