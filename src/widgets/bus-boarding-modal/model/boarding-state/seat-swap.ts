import type { BusPassenger } from "@/entities/bus";

export interface SeatPlace {
  busId: string;
  busNumber: number;
  seatNumber: number;
}

/** Uma troca em andamento: quem muda, de onde sai e para onde vai. */
export interface SeatSwap {
  passenger: BusPassenger;
  origin: SeatPlace;
  /** A poltrona escolhida, à espera da confirmação. */
  target: SeatPlace | null;
  /** A que outra pessoa ocupou antes da confirmação. Some na próxima escolha. */
  lostSeat: SeatPlace | null;
}

export function isSamePlace(place: SeatPlace | null, busId: string, seatNumber: number): boolean {
  return place?.busId === busId && place.seatNumber === seatNumber;
}
