import type { EventOccupancy, OccupancyDayStatus } from "../../model";

/** Forma do backend para a ocupação do evento, dia a dia. */
export interface EventOccupancyDto {
  days: EventDayOccupancyDto[];
}

interface EventDayOccupancyDto {
  eventDayId: string;
  date: string;
  label: string;
  status: OccupancyDayStatus;
  departureTime: string;
  returnTime: string;
  passengers: number;
  capacity: number;
  occupied: number;
  free: number;
  withoutSeat: number;
  buses: BusOccupancyDto[];
}

interface BusOccupancyDto {
  id: string;
  number: number;
  label: string | null;
  capacity: number;
  occupiedSeats: number[];
}

/** Converte o DTO do backend no model usado no frontend. */
export function mapEventOccupancy(dto: EventOccupancyDto): EventOccupancy {
  return {
    days: dto.days.map((day) => ({
      id: day.eventDayId,
      date: day.date,
      status: day.status,
      departureTime: day.departureTime,
      returnTime: day.returnTime,
      passengers: day.passengers,
      capacity: day.capacity,
      occupied: day.occupied,
      free: day.free,
      withoutSeat: day.withoutSeat,
      buses: day.buses.map(({ id, number, label, capacity, occupiedSeats }) => ({
        id,
        number,
        label,
        capacity,
        occupiedSeats,
      })),
    })),
  };
}
