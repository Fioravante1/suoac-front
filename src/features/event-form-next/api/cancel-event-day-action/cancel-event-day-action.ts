"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { EventDayInEvent } from "@/entities/event";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";

/** Cancela um dia de evento aberto; no último dia ativo a API cancela o evento junto. */
export async function cancelEventDayAction(dayId: string): Promise<EventFormActionResult<EventDayInEvent>> {
  if (!dayId) return { success: false, error: "Dia inválido." };

  try {
    const data = await httpClient<EventDayInEvent>(endpoints.eventDays.cancel(dayId), { method: "PATCH" });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível cancelar o dia.");
  }
}
