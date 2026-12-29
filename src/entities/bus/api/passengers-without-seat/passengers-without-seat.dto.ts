import type { PassengerWithoutSeat } from "../../model";

/** Forma do backend para quem está sem poltrona no dia. */
export interface PassengerWithoutSeatDto {
  eventPassengerId: string;
  name: string;
  congregation: { id: string; name: string };
  registeredAt: string;
}

/** Converte o DTO do backend no model usado no frontend. */
export function mapPassengerWithoutSeat(dto: PassengerWithoutSeatDto): PassengerWithoutSeat {
  return {
    eventPassengerId: dto.eventPassengerId,
    name: dto.name,
    congregationName: dto.congregation.name,
    registeredAt: dto.registeredAt,
  };
}
