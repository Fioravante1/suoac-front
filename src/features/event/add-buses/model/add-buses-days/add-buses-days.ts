import {
  BUS_DEFAULT_CAPACITY,
  calculateOccupancyPercentage,
  getOccupancySeverity,
  isCancelledDay,
  type EventDayOccupancy,
  type OccupancySeverity,
} from "@/entities/bus";
import { formatDayMonth, formatWeekday, formatWeekdayShort } from "@/shared/lib";

export interface AddBusesDayOption {
  id: string;
  name: string;
  hint: string;
  isDisabled: boolean;
}

export interface AddBusesPreviewRow {
  id: string;
  name: string;
  isSelected: boolean;
  busesBefore: number;
  busesAfter: number;
  /** Nulo no dia que continua sem ônibus: não há capacidade para calcular. */
  percentage: number | null;
  severity: OccupancySeverity;
}

function hasRepeatedWeekday(days: EventDayOccupancy[]): boolean {
  return new Set(days.map((day) => formatWeekday(day.date))).size < days.length;
}

/** "Sexta", como no desenho; com a data quando o evento repete o dia da semana. */
function formatDayName(day: EventDayOccupancy, withDate: boolean): string {
  const weekday = formatWeekday(day.date).replace("-feira", "");
  const name = weekday.charAt(0).toUpperCase() + weekday.slice(1);

  return withDate ? `${name}, ${formatDayMonth(day.date)}` : name;
}

function describeDay(day: EventDayOccupancy): string {
  if (isCancelledDay(day)) return "Dia cancelado";
  if (day.capacity === 0) return "Sem ônibus";

  return `${calculateOccupancyPercentage(day.occupied, day.capacity)}% ocupado`;
}

/** Os dias para escolher, na ordem do evento. O cancelado aparece, mas não recebe ônibus. */
export function buildDayOptions(days: EventDayOccupancy[]): AddBusesDayOption[] {
  const withDate = hasRepeatedWeekday(days);

  return days.map((day) => ({
    id: day.id,
    name: formatDayName(day, withDate),
    hint: describeDay(day),
    isDisabled: isCancelledDay(day),
  }));
}

/** Os dias que podem receber ônibus, na ordem do evento. */
export function findActiveDayIds(days: EventDayOccupancy[]): string[] {
  return days.filter((day) => !isCancelledDay(day)).map((day) => day.id);
}

/** Tira da escolha o dia cancelado depois de marcado, ou que saiu do evento. */
export function keepActiveDayIds(selectedIds: string[], days: EventDayOccupancy[]): string[] {
  return findActiveDayIds(days).filter((dayId) => selectedIds.includes(dayId));
}

/**
 * Como cada dia ativo fica depois de salvar. No dia escolhido, a API dá poltrona a quem estava sem
 * até acabar a capacidade nova, então a ocupação sai dos inscritos, e não dos sentados de agora.
 */
export function buildPreview(days: EventDayOccupancy[], selectedIds: string[], quantity: number): AddBusesPreviewRow[] {
  const withDate = hasRepeatedWeekday(days);

  return days
    .filter((day) => !isCancelledDay(day))
    .map((day) => {
      const isSelected = selectedIds.includes(day.id);
      const addedBuses = isSelected ? quantity : 0;
      const capacity = day.capacity + addedBuses * BUS_DEFAULT_CAPACITY;
      const occupied = isSelected ? Math.min(day.passengers, capacity) : day.occupied;
      const percentage = calculateOccupancyPercentage(occupied, capacity);
      const shortName = formatWeekdayShort(day.date);

      return {
        id: day.id,
        name: withDate ? `${shortName}, ${formatDayMonth(day.date)}` : shortName,
        isSelected,
        busesBefore: day.buses.length,
        busesAfter: day.buses.length + addedBuses,
        percentage: capacity === 0 ? null : percentage,
        severity: getOccupancySeverity(percentage),
      };
    });
}
