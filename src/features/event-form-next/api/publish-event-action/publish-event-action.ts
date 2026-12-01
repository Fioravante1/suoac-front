"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import { EVENT_STATUSES, type Event } from "@/entities/event";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";

/** Abre as inscrições do rascunho. A resposta do `PATCH` vem sem os dias. */
export async function publishEventAction(eventId: string): Promise<EventFormActionResult<Event>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    const data = await httpClient<Event>(endpoints.events.updateStatus(eventId), {
      method: "PATCH",
      body: { status: EVENT_STATUSES.OPEN },
    });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível abrir as inscrições.");
  }
}
