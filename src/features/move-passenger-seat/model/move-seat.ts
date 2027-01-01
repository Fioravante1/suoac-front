import { z } from "zod";

import { actionId, type ActionResult } from "@/shared/api";

export const MOVE_SEAT_ERROR = "Não foi possível trocar a poltrona. Tente novamente.";

/** `code` da API quando alguém ocupou a poltrona antes da confirmação. */
export const SEAT_TAKEN_CODE = "SEAT_TAKEN";

export const moveSeatInputSchema = z.object({
  eventPassengerId: actionId(MOVE_SEAT_ERROR),
  eventDayId: actionId(MOVE_SEAT_ERROR),
  busId: actionId(MOVE_SEAT_ERROR),
  seatNumber: z.number().int().min(1),
});

export type MoveSeatInput = z.infer<typeof moveSeatInputSchema>;

/** Onde o passageiro ficou no dia, depois da troca. */
export interface MovedSeat {
  eventPassengerId: string;
  eventDayId: string;
  busId: string;
  busNumber: number;
  seatNumber: number;
}

/** O `code` separa a poltrona ocupada, que volta para a escolha, das outras recusas. */
export type MoveSeatResult = ActionResult<MovedSeat>;
