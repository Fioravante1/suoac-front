import { toEventCalendarDate } from "@/entities/event";
import { formatDayMonth, formatWeekday } from "@/shared/lib";

/** O dia de um prazo do evento, em São Paulo: "Segunda, 12/10". */
export function formatDeadlineDate(instant: string): string {
  const date = toEventCalendarDate(instant);
  const weekday = formatWeekday(date).replace("-feira", "");

  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDayMonth(date)}`;
}
