import {
  BUS_DEFAULT_CAPACITY,
  OCCUPANCY_DAY_STATUSES,
  type BusBoarding,
  type BusOccupancy,
  type BusPassenger,
  type EventDayOccupancy,
} from "@/entities/bus";
import { EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";

export function buildPassenger(seatNumber: number, overrides: Partial<BusPassenger> = {}): BusPassenger {
  return {
    eventPassengerId: `ep-${seatNumber}`,
    seatNumber,
    name: `Passageiro ${seatNumber}`,
    rg: `${seatNumber}`,
    congregationName: "Centro",
    paymentStatus: "PAID",
    eventDayIds: ["friday"],
    ...overrides,
  };
}

export const LUCIA = buildPassenger(14, {
  name: "Lúcia Ferreira",
  rg: "93.127.498-6",
  congregationName: "Jardim Paulista",
  paymentStatus: "PARTIAL",
  eventDayIds: ["friday", "sunday"],
});

/** O embarque e a ocupação do mesmo ônibus, sempre de acordo um com o outro. */
export function buildBoarding(number: number, passengers: BusPassenger[]): BusBoarding {
  return {
    bus: { id: `bus-${number}`, number, label: null, capacity: BUS_DEFAULT_CAPACITY },
    day: { id: "friday", date: "2026-10-23T00:00:00.000Z", departureTime: "06:30", returnTime: "18:30" },
    passengers,
  };
}

export function toBusOccupancy({ bus, passengers }: BusBoarding): BusOccupancy {
  return { ...bus, occupiedSeats: passengers.map(({ seatNumber }) => seatNumber) };
}

export function buildFullBus(number: number): BusBoarding {
  return buildBoarding(
    number,
    Array.from({ length: BUS_DEFAULT_CAPACITY }, (_, index) =>
      buildPassenger(index + 1, { eventPassengerId: `full-${number}-${index + 1}` }),
    ),
  );
}

export function buildDay(buses: BusOccupancy[], overrides: Partial<EventDayOccupancy> = {}): EventDayOccupancy {
  const capacity = buses.reduce((total, bus) => total + bus.capacity, 0);
  const occupied = buses.reduce((total, bus) => total + bus.occupiedSeats.length, 0);

  return {
    id: "friday",
    date: "2026-10-23T00:00:00.000Z",
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:30",
    returnTime: "18:30",
    passengers: occupied,
    capacity,
    occupied,
    free: capacity - occupied,
    withoutSeat: 0,
    buses,
    ...overrides,
  };
}

export const SUNDAY = buildDay([], { id: "sunday", date: "2026-10-25T00:00:00.000Z" });

export const EVENT: Event = {
  id: "event-1",
  title: "Congresso",
  type: EVENT_TYPES.REGIONAL_CONVENTION,
  ticketPrice: "75.00",
  status: EVENT_STATUSES.OPEN,
  registrationDeadline: "2026-10-01T00:00:00.000Z",
  paymentDeadline: "2026-10-10T00:00:00.000Z",
  venue: "Salão de Assembleias",
  address: null,
  city: null,
  state: null,
  observations: null,
  circuitId: "circuit-1",
  createdById: "user-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
