import { toEventCalendarDate } from "@/entities/event";
import { formatDayMonth, formatWeekday } from "@/shared/lib";

/** O dia da semana de uma data de calendário, curto: "Segunda". */
export function formatDeadlineWeekday(date: string): string {
  const weekday = formatWeekday(date).replace("-feira", "");

  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}`;
}

/** O dia de um prazo do evento, em São Paulo: "Segunda, 12/10". */
export function formatDeadlineDate(instant: string): string {
  const date = toEventCalendarDate(instant);

  return `${formatDeadlineWeekday(date)}, ${formatDayMonth(date)}`;
}
