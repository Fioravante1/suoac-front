import {
  BUS_DEFAULT_CAPACITY,
  OCCUPANCY_SEVERITIES,
  calculateOccupancyPercentage,
  countBusesNeeded,
  getOccupancySeverity,
  isCancelledDay,
  type EventDayOccupancy,
} from "@/entities/bus";
import { formatDayMonth, formatInteger, formatWeekday, formatWeekdayShort, pluralize } from "@/shared/lib";

export const DAY_STATES = {
  CANCELLED: "cancelled",
  WITHOUT_BUSES: "without-buses",
  WITH_BUSES: "with-buses",
} as const;

export type DayState = (typeof DAY_STATES)[keyof typeof DAY_STATES];

export type DayTone = "neutral" | "normal" | "warning" | "critical";

const WEEKDAY_SUFFIX = "-feira";

/** O que o bloco mostra no dia: as plantas, o convite para adicionar ônibus ou o cancelamento. */
export function getDayState(day: EventDayOccupancy): DayState {
  if (isCancelledDay(day)) return DAY_STATES.CANCELLED;
  if (day.buses.length === 0) return DAY_STATES.WITHOUT_BUSES;

  return DAY_STATES.WITH_BUSES;
}

/** Gente sem poltrona é sempre crítico, qualquer que seja o percentual. */
export function getDayTone(day: EventDayOccupancy): DayTone {
  const state = getDayState(day);

  if (state === DAY_STATES.CANCELLED) return "neutral";
  if (day.withoutSeat > 0) return "critical";
  if (state === DAY_STATES.WITHOUT_BUSES) return "neutral";

  return getOccupancySeverity(getDayPercentage(day));
}

export function getDayPercentage(day: EventDayOccupancy): number {
  return calculateOccupancyPercentage(day.occupied, day.capacity);
}

/** "Sexta-feira", "Sábado". */
export function getDayName(day: EventDayOccupancy): string {
  const weekday = formatWeekday(day.date);

  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

/** Com mais de 3 dias os cartões estreitam, e "Sexta-feira" vira "Sexta". */
export function getCompactDayName(day: EventDayOccupancy): string {
  return getDayName(day).replace(WEEKDAY_SUFFIX, "");
}

/** "Sexta-feira, 23/10". */
export function getDayTitle(day: EventDayOccupancy): string {
  return `${getDayName(day)}, ${formatDayMonth(day.date)}`;
}

function isFeminineDay(day: EventDayOccupancy): boolean {
  return getDayName(day).endsWith(WEEKDAY_SUFFIX);
}

export interface DayCardText {
  value: string;
  detail: string;
}

/** Os textos do cartão do dia no desktop: "83%" e "143 livres", ou o que o dia tiver de mais grave. */
export function getDayCardText(day: EventDayOccupancy): DayCardText {
  const state = getDayState(day);
  const value = `${getDayPercentage(day)}%`;

  if (state === DAY_STATES.CANCELLED) return { value: "Cancelado", detail: "" };
  if (state === DAY_STATES.WITHOUT_BUSES) return { value: formatInteger(day.withoutSeat), detail: "sem poltrona" };
  if (day.withoutSeat > 0) return { value, detail: `${formatInteger(day.withoutSeat)} sem poltrona` };

  return { value, detail: `${formatInteger(day.free)} ${pluralize(day.free, "livre", "livres")}` };
}

/** O dia no controle segmentado do celular e do tablet: "Sex" e "83%". */
export function getDaySegmentText(day: EventDayOccupancy): DayCardText {
  const state = getDayState(day);
  const value = formatWeekdayShort(day.date);

  if (state === DAY_STATES.CANCELLED) return { value, detail: "cancelado" };
  if (state === DAY_STATES.WITHOUT_BUSES) return { value, detail: "sem ônibus" };
  if (day.withoutSeat > 0) return { value, detail: `${formatInteger(day.withoutSeat)} sem lugar` };

  return { value, detail: `${getDayPercentage(day)}%` };
}

/** "19 ônibus de 46 lugares", ou só "19 ônibus" quando as capacidades diferem. */
export function getFleetText({ buses }: EventDayOccupancy): string {
  const [firstBus] = buses;

  if (!firstBus) return "";

  const isUniform = buses.every((bus) => bus.capacity === firstBus.capacity);
  const count = `${formatInteger(buses.length)} ônibus`;

  return isUniform ? `${count} de ${firstBus.capacity} lugares` : count;
}

/** Linha de apoio do título. Num evento de 1 dia não há o que escolher: ela diz o dia. */
export function getOccupancyHint(day: EventDayOccupancy, isSingleDay: boolean): string {
  const lead = isSingleDay ? getDayTitle(day) : "Escolha um dia para ver os assentos";
  const fleet = getDayState(day) === DAY_STATES.WITH_BUSES ? getFleetText(day) : "";

  return [lead, fleet].filter(Boolean).join(" · ");
}

export interface DayHeadline {
  value: string;
  label: string;
}

/** O número grande do dia: quem está sem poltrona, se houver alguém; senão, os lugares livres. */
export function getDayHeadline(day: EventDayOccupancy): DayHeadline {
  if (day.withoutSeat > 0) {
    return {
      value: formatInteger(day.withoutSeat),
      label: `${pluralize(day.withoutSeat, "passageiro", "passageiros")} sem poltrona`,
    };
  }

  return { value: formatInteger(day.free), label: pluralize(day.free, "lugar livre", "lugares livres") };
}

/**
 * O que falta para quem está sem poltrona. Só diz que os ônibus estão lotados quando estão: sobrar
 * lugar com gente esperando é raro, mas acontece enquanto a API não redistribui as poltronas.
 */
export function getWaitingMessage(day: EventDayOccupancy): string {
  const situation = getFleetSituation(day);
  const missingBuses = countBusesNeeded(Math.max(0, day.withoutSeat - day.free));

  if (missingBuses === 0) return situation;

  const increment = day.free > 0 ? `${missingBuses} ônibus` : String(missingBuses);

  return `${situation} Com mais ${increment}, todos recebem poltrona.`;
}

function getFleetSituation({ buses, free }: EventDayOccupancy): string {
  if (free > 0) {
    return `Ainda há ${formatInteger(free)} ${pluralize(free, "lugar livre", "lugares livres")} nos ônibus deste dia.`;
  }
  if (buses.length === 1) return "O único ônibus está lotado.";

  return `Os ${buses.length} ônibus estão lotados.`;
}

/** Aviso de 80% e de 95%, ou `null` abaixo disso e quando já há aviso de gente sem poltrona. */
export function getCapacityWarning(day: EventDayOccupancy): string | null {
  if (day.withoutSeat > 0) return null;

  const severity = getOccupancySeverity(getDayPercentage(day));

  if (severity === OCCUPANCY_SEVERITIES.CRITICAL) return "Acima de 95% da capacidade";
  if (severity === OCCUPANCY_SEVERITIES.WARNING) return "Passou do alerta de 80% da capacidade";

  return null;
}

export interface WithoutBusesText {
  title: string;
  description: string;
  /** Quantos ônibus são precisos, no mínimo; `null` sem ninguém inscrito no dia. */
  need: string | null;
}

export function getWithoutBusesText(day: EventDayOccupancy): WithoutBusesText {
  const title = `Nenhum ônibus ${isFeminineDay(day) ? "na" : "no"} ${getDayName(day).toLowerCase()}`;

  if (day.withoutSeat === 0) {
    return {
      title,
      description: "Ninguém se inscreveu neste dia ainda. Com os ônibus cadastrados, cada um recebe a sua poltrona.",
      need: null,
    };
  }

  const people = `${formatInteger(day.withoutSeat)} ${pluralize(day.withoutSeat, "passageiro", "passageiros")}`;
  const needed = countBusesNeeded(day.withoutSeat);

  return {
    title,
    description: `${people} já ${pluralize(day.withoutSeat, "inscrito", "inscritos")} neste dia. Ao adicionar os ônibus, cada um recebe a sua poltrona automaticamente.`,
    need: `Para ${people}, ${pluralize(needed, "é", "são")} pelo menos ${needed} ônibus de ${BUS_DEFAULT_CAPACITY} lugares.`,
  };
}

/** "Sexta-feira, 23/10, foi cancelada". */
export function getCancelledTitle(day: EventDayOccupancy): string {
  return `${getDayTitle(day)}, foi ${isFeminineDay(day) ? "cancelada" : "cancelado"}`;
}
