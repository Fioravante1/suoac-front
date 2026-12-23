import type { EventDayOccupancy } from "@/entities/bus";
import { formatDayMonth, formatWeekday, formatWeekdayShort } from "@/shared/lib";

const WEEKDAY_SUFFIX = "-feira";

/** "Sexta-feira, 23/10". */
export function getDayTitle(date: string): string {
  const weekday = formatWeekday(date);

  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDayMonth(date)}`;
}

/** "na sexta-feira", "no sábado". */
export function getOnWeekday(date: string): string {
  const weekday = formatWeekday(date).toLowerCase();

  return `${weekday.endsWith(WEEKDAY_SUFFIX) ? "na" : "no"} ${weekday}`;
}

/** Primeiro nome e inicial do último, o que cabe na poltrona: "Lúcia F.". */
export function toSeatName(name: string): string {
  const [first = "", ...others] = name.trim().split(/\s+/);
  const last = others.at(-1);

  return last ? `${first} ${last.charAt(0)}.` : first;
}

/** Os dias em que a pessoa viaja: "Sex · Sáb · Dom". Vazio enquanto os dias do evento não chegam. */
export function getTripText(eventDayIds: readonly string[], days: readonly EventDayOccupancy[]): string {
  return days
    .filter((day) => eventDayIds.includes(day.id))
    .map((day) => formatWeekdayShort(day.date))
    .join(" · ");
}

interface SeatRouteInput {
  fromBusNumber: number;
  toBusNumber: number;
  date: string;
}

/** O que muda e até onde a troca vale: "Continua no ônibus 3 · só na sexta-feira, 23/10". */
export function getRouteText({ fromBusNumber, toBusNumber, date }: SeatRouteInput): string {
  const isSameBus = fromBusNumber === toBusNumber;
  const route = isSameBus
    ? `Continua no ônibus ${fromBusNumber}`
    : `Do ônibus ${fromBusNumber} para o ônibus ${toBusNumber}`;

  return `${route} · só ${getOnWeekday(date)}, ${formatDayMonth(date)}`;
}
