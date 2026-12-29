import type { BusBoarding, EventDayOccupancy } from "@/entities/bus";

/**
 * O dia com o ônibus aberto contado pela própria lista de passageiros. A ocupação do evento e a
 * lista são duas consultas, de idades diferentes: sem isto, o cabeçalho poderia dizer 2 ocupados
 * com 3 pessoas na planta.
 */
export function syncDayWithBoarding(day: EventDayOccupancy, boarding: BusBoarding | undefined): EventDayOccupancy {
  if (!boarding) return day;

  const { bus, passengers } = boarding;

  return {
    ...day,
    buses: day.buses.map((dayBus) =>
      dayBus.id === bus.id
        ? { ...dayBus, capacity: bus.capacity, occupiedSeats: passengers.map(({ seatNumber }) => seatNumber) }
        : dayBus,
    ),
  };
}
