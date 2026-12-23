import type { BusBoarding, BusPassenger } from "../../model";

/** Forma do backend para os passageiros de um ônibus. */
export interface BusPassengersDto {
  bus: { id: string; number: number; label: string | null; capacity: number };
  day: { eventDayId: string; date: string; label: string; departureTime: string; returnTime: string };
  passengers: BusPassengerDto[];
}

interface BusPassengerDto {
  eventPassengerId: string;
  seatNumber: number;
  name: string;
  rg: string;
  congregation: { id: string; name: string };
  paymentStatus: BusPassenger["paymentStatus"];
  eventDayIds: string[];
}

/** Converte o DTO do backend no model usado no frontend. */
export function mapBusBoarding({ bus, day, passengers }: BusPassengersDto): BusBoarding {
  return {
    bus: { id: bus.id, number: bus.number, label: bus.label, capacity: bus.capacity },
    day: { id: day.eventDayId, date: day.date, departureTime: day.departureTime, returnTime: day.returnTime },
    passengers: passengers.map(({ congregation, ...passenger }) => ({
      eventPassengerId: passenger.eventPassengerId,
      seatNumber: passenger.seatNumber,
      name: passenger.name,
      rg: passenger.rg,
      congregationName: congregation.name,
      paymentStatus: passenger.paymentStatus,
      eventDayIds: passenger.eventDayIds,
    })),
  };
}
