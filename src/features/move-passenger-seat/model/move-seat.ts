/** `code` da API quando alguém ocupou a poltrona antes da confirmação. */
export const SEAT_TAKEN_CODE = "SEAT_TAKEN";

export interface MoveSeatInput {
  eventPassengerId: string;
  eventDayId: string;
  busId: string;
  seatNumber: number;
}

/** Onde o passageiro ficou no dia, depois da troca. */
export interface MovedSeat {
  eventPassengerId: string;
  eventDayId: string;
  busId: string;
  busNumber: number;
  seatNumber: number;
}

/** O `code` separa a poltrona ocupada, que volta para a escolha, das outras recusas. */
export type MoveSeatResult = { success: true; data: MovedSeat } | { success: false; error: string; code?: string };
