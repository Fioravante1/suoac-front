"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";

/** Exclui o rascunho. */
export async function deleteEventAction(eventId: string): Promise<EventFormActionResult> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    await httpClient<void>(endpoints.events.delete(eventId), { method: "DELETE" });

    return { success: true, data: undefined };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível excluir o evento.");
  }
}
