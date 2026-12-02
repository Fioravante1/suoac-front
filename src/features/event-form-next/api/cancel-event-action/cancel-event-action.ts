"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { Event } from "@/entities/event";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";

/** Cancela o evento aberto: todos os dias e as inscrições. */
export async function cancelEventAction(eventId: string): Promise<EventFormActionResult<Event>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    const data = await httpClient<Event>(endpoints.events.cancel(eventId), { method: "PATCH" });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível cancelar o evento.");
  }
}
