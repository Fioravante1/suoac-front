import { formatInteger } from "@/shared/lib";

/** Lugares por ônibus. Repetida na API (`DEFAULT_BUS_CAPACITY`), que grava esse valor ao cadastrar. */
export const BUS_DEFAULT_CAPACITY = 46;

/** Ocupação, em % da capacidade, a partir da qual o dia entra em alerta. Repetida na API. */
export const OCCUPANCY_WARNING_THRESHOLD = 80;

/** Ocupação, em % da capacidade, a partir da qual o dia é crítico. Repetida na API. */
export const OCCUPANCY_CRITICAL_THRESHOLD = 95;

export const OCCUPANCY_DAY_STATUSES = {
  ACTIVE: "ACTIVE",
  CANCELLED: "CANCELLED",
} as const;

export type OccupancyDayStatus = (typeof OCCUPANCY_DAY_STATUSES)[keyof typeof OCCUPANCY_DAY_STATUSES];

export const OCCUPANCY_SEVERITIES = {
  NORMAL: "normal",
  WARNING: "warning",
  CRITICAL: "critical",
} as const;

export type OccupancySeverity = (typeof OCCUPANCY_SEVERITIES)[keyof typeof OCCUPANCY_SEVERITIES];

export const BUS_FILTERS = {
  ALL: "all",
  AVAILABLE: "available",
  FULL: "full",
} as const;

export type BusFilter = (typeof BUS_FILTERS)[keyof typeof BUS_FILTERS];

export const BUS_FILTER_LABELS: Record<BusFilter, string> = {
  [BUS_FILTERS.ALL]: "Todos",
  [BUS_FILTERS.AVAILABLE]: "Com vagas",
  [BUS_FILTERS.FULL]: "Lotados",
};

export interface BusOccupancy {
  id: string;
  number: number;
  /** Empresa do ônibus, quando informada. */
  label: string | null;
  capacity: number;
  /** Números das poltronas ocupadas, em ordem crescente. */
  occupiedSeats: number[];
}

export interface EventDayOccupancy {
  id: string;
  date: string;
  status: OccupancyDayStatus;
  departureTime: string;
  returnTime: string;
  /** Inscritos no dia, com ou sem poltrona. */
  passengers: number;
  capacity: number;
  occupied: number;
  free: number;
  /** No dia cancelado conta todos os inscritos, porque as poltronas foram liberadas. */
  withoutSeat: number;
  buses: BusOccupancy[];
}

export interface EventOccupancy {
  days: EventDayOccupancy[];
}

export function isCancelledDay(day: Pick<EventDayOccupancy, "status">): boolean {
  return day.status === OCCUPANCY_DAY_STATUSES.CANCELLED;
}

/** O dia que abre a ocupação: o primeiro não cancelado, ou o primeiro quando todos foram. */
export function pickInitialOccupancyDayId(days: EventDayOccupancy[]): string | null {
  const initialDay = days.find((day) => !isCancelledDay(day)) ?? days[0];

  return initialDay?.id ?? null;
}

/**
 * Percentual ocupado, sempre arredondado para baixo: com um lugar livre o dia não chega a 100%, e
 * os avisos de 80% e 95% só aparecem quando a marca foi mesmo atingida.
 */
export function calculateOccupancyPercentage(occupied: number, capacity: number): number {
  if (capacity === 0) return 0;

  return Math.floor((occupied / capacity) * 100);
}

export function getOccupancySeverity(percentage: number): OccupancySeverity {
  if (percentage >= OCCUPANCY_CRITICAL_THRESHOLD) return OCCUPANCY_SEVERITIES.CRITICAL;
  if (percentage >= OCCUPANCY_WARNING_THRESHOLD) return OCCUPANCY_SEVERITIES.WARNING;

  return OCCUPANCY_SEVERITIES.NORMAL;
}

export function countFreeSeats(bus: Pick<BusOccupancy, "capacity" | "occupiedSeats">): number {
  return Math.max(0, bus.capacity - bus.occupiedSeats.length);
}

export function filterDayBuses(buses: BusOccupancy[], filter: BusFilter): BusOccupancy[] {
  if (filter === BUS_FILTERS.AVAILABLE) return buses.filter((bus) => countFreeSeats(bus) > 0);
  if (filter === BUS_FILTERS.FULL) return buses.filter((bus) => countFreeSeats(bus) === 0);

  return buses;
}

export function countBusFilters(buses: BusOccupancy[]): Record<BusFilter, number> {
  const available = filterDayBuses(buses, BUS_FILTERS.AVAILABLE).length;

  return {
    [BUS_FILTERS.ALL]: buses.length,
    [BUS_FILTERS.AVAILABLE]: available,
    [BUS_FILTERS.FULL]: buses.length - available,
  };
}

/** Quantos ônibus de tamanho padrão são precisos, no mínimo, para esse número de pessoas. */
export function countBusesNeeded(passengers: number): number {
  return Math.ceil(passengers / BUS_DEFAULT_CAPACITY);
}

/** O dia ativo com mais ônibus. Cada dia tem a sua frota: somar os dias repetiria os ônibus. */
function findBusiestDay({ days }: EventOccupancy): EventDayOccupancy | undefined {
  return days.filter((day) => !isCancelledDay(day)).sort((a, b) => b.buses.length - a.buses.length)[0];
}

/** Quantos ônibus o evento tem, para os contadores do painel. */
export function countEventBuses(occupancy: EventOccupancy): number {
  return findBusiestDay(occupancy)?.buses.length ?? 0;
}

/** Apoio do atalho Ônibus na tela Mais: "19 ônibus · 874 lugares". */
export function formatEventBusesHint(occupancy: EventOccupancy): string {
  const day = findBusiestDay(occupancy);

  if (!day || day.buses.length === 0) return "Nenhum ônibus cadastrado";

  return `${formatInteger(day.buses.length)} ônibus · ${formatInteger(day.capacity)} lugares`;
}
