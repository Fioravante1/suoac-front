"use server";

import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";

import type { MovedSeat, MoveSeatInput, MoveSeatResult } from "../model";

const GENERIC_ERROR = "Não foi possível trocar a poltrona. Tente novamente.";

/** Põe o passageiro em outra poltrona livre do mesmo dia. Os outros dias dele não mudam. */
export async function movePassengerSeatAction(input: MoveSeatInput): Promise<MoveSeatResult> {
  const { eventPassengerId, eventDayId, busId, seatNumber } = input;

  if (!eventPassengerId || !eventDayId || !busId) return { success: false, error: GENERIC_ERROR };

  try {
    const data = await httpClient<MovedSeat>(endpoints.eventPassengers.moveSeat(eventPassengerId, eventDayId), {
      method: "PATCH",
      body: { busId, seatNumber },
    });

    return { success: true, data };
  } catch (error) {
    if (!(error instanceof HttpError)) return { success: false, error: GENERIC_ERROR };

    const code = error.body?.code;

    return { success: false, error: error.message || GENERIC_ERROR, ...(typeof code === "string" ? { code } : {}) };
  }
}
