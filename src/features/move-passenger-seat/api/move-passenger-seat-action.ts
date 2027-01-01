"use server";

import { actionPayload } from "@/shared/api";
import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import {
  MOVE_SEAT_ERROR,
  moveSeatInputSchema,
  type MovedSeat,
  type MoveSeatInput,
  type MoveSeatResult,
} from "../model";

/** Põe o passageiro em outra poltrona livre do mesmo dia. Os outros dias dele não mudam. */
export async function movePassengerSeatAction(input: MoveSeatInput): Promise<MoveSeatResult> {
  return runAction({
    schema: actionPayload(moveSeatInputSchema, MOVE_SEAT_ERROR),
    input,
    handler: ({ eventPassengerId, eventDayId, busId, seatNumber }) =>
      httpClient<MovedSeat>(endpoints.eventPassengers.moveSeat(eventPassengerId, eventDayId), {
        method: "PATCH",
        body: { busId, seatNumber },
      }),
    failureMessage: (error) => (error instanceof HttpError && error.message) || MOVE_SEAT_ERROR,
  });
}
