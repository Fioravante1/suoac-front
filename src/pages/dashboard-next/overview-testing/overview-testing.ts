import { BUS_DEFAULT_CAPACITY, OCCUPANCY_DAY_STATUSES, type EventDayOccupancy } from "@/entities/bus";
import { CONGREGATION_LIST_STATUSES } from "@/entities/congregation";
import { EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";
import { PAYMENT_STATUSES } from "@/entities/event-passenger";

import type { CongregationDashboard, CongregationPassengers, OverviewCongregation } from "../model";

const CREATED_AT = "2026-08-01T12:00:00.000Z";

/** Evento aberto, com as inscrições até segunda, 12/10, e três dias de viagem. */
export const EVENT: Event = {
  id: "event-1",
  title: "Congresso Regional",
  type: EVENT_TYPES.REGIONAL_CONVENTION,
  ticketPrice: "120.00",
  status: EVENT_STATUSES.OPEN,
  registrationDeadline: "2026-10-13T02:59:59.999Z",
  paymentDeadline: "2026-10-16T02:59:59.999Z",
  venue: "Salão de Assembleias",
  address: null,
  city: null,
  state: null,
  observations: null,
  circuitId: "circuit-1",
  createdById: "user-1",
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  days: [
    { id: "friday", date: "2026-10-23T00:00:00.000Z" },
    { id: "saturday", date: "2026-10-24T00:00:00.000Z" },
    { id: "sunday", date: "2026-10-25T00:00:00.000Z" },
  ].map(({ id, date }, index) => ({
    id,
    date,
    eventId: "event-1",
    dayNumber: index + 1,
    label: `Dia ${index + 1}`,
    status: "ACTIVE",
    departureTime: "06:00",
    returnTime: "18:00",
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  })),
};

/** Dia com um ônibus para cada quantidade de poltronas ocupadas informada. */
export function buildOccupancyDay(
  id: string,
  occupiedByBus: readonly number[],
  overrides: Partial<EventDayOccupancy> = {},
): EventDayOccupancy {
  const capacity = occupiedByBus.length * BUS_DEFAULT_CAPACITY;
  const occupied = occupiedByBus.reduce((total, count) => total + count, 0);

  return {
    id,
    date: EVENT.days?.find((day) => day.id === id)?.date ?? "2026-10-23T00:00:00.000Z",
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:00",
    returnTime: "18:00",
    passengers: occupied,
    capacity,
    occupied,
    free: capacity - occupied,
    withoutSeat: 0,
    buses: occupiedByBus.map((count, index) => ({
      id: `${id}-bus-${index + 1}`,
      number: index + 1,
      label: null,
      capacity: BUS_DEFAULT_CAPACITY,
      occupiedSeats: Array.from({ length: count }, (_, seat) => seat + 1),
    })),
    ...overrides,
  };
}

/** Dois ônibus lotados e doze pessoas sem poltrona. */
export const FULL_SATURDAY = buildOccupancyDay("saturday", [46, 46], { withoutSeat: 12 });

/** Dois dias com inscritos e nenhum ônibus. */
export const WITHOUT_BUSES = {
  days: [buildOccupancyDay("friday", [], { withoutSeat: 30 }), buildOccupancyDay("saturday", [], { withoutSeat: 28 })],
};

/** Uma congregação por percentual, com 10 inscritos; `null` é a que não tem ninguém. */
export function buildCongregations(percentages: readonly (number | null)[]): OverviewCongregation[] {
  return percentages.map((paidPercentage, index) => ({
    id: `congregation-${index + 1}`,
    name: `Congregação ${index + 1}`,
    passengers: paidPercentage === null ? 0 : 10,
    paidPercentage,
    listStatus: index === 0 ? CONGREGATION_LIST_STATUSES.FINALIZED : CONGREGATION_LIST_STATUSES.PENDING,
  }));
}

/** Os números do desenho: 64 inscritos, 78% pago e o sábado como o dia mais cheio. */
export const CONGREGATION_DASHBOARD: CongregationDashboard = {
  totalPassengers: 64,
  totalExpected: "6400.00",
  totalOutstanding: "1410.00",
  pendingPassengers: 14,
  days: [
    { id: "friday", date: "2026-10-23T00:00:00.000Z", passengers: 62, freeSeats: 40 },
    { id: "saturday", date: "2026-10-24T00:00:00.000Z", passengers: 64, freeSeats: 24 },
    { id: "sunday", date: "2026-10-25T00:00:00.000Z", passengers: 51, freeSeats: null },
  ],
};

export const CONGREGATION_PASSENGERS: CongregationPassengers = {
  total: 64,
  passengers: [
    {
      id: "bruno",
      name: "Bruno Carvalho",
      days: [
        { id: "friday", date: "2026-10-23T00:00:00.000Z" },
        { id: "saturday", date: "2026-10-24T00:00:00.000Z" },
      ],
      totalAmount: "80.00",
      paidAmount: "40.00",
      paymentStatus: PAYMENT_STATUSES.PARTIAL,
    },
  ],
};

export const TEAM_MEMBERS = [
  { id: "ana", name: "Ana Souza", role: "CONGREGATION_COORDINATOR" },
  { id: "paulo", name: "Paulo Lima", role: "CONGREGATION_ASSISTANT" },
] as const;
