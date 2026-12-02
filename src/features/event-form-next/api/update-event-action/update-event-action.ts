"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { Event } from "@/entities/event";

import type { EventFieldChanges } from "../../model/event-form-plan";
import { toEventFormFailure, type EventFormActionResult } from "../action-failure";
import { toUpdateEventDto } from "../event-form-dto";

/** Salva os campos que mudaram; a resposta do `PATCH` vem sem os dias. */
export async function updateEventAction(
  eventId: string,
  fields: EventFieldChanges,
): Promise<EventFormActionResult<Event>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  const body = toUpdateEventDto(fields);

  if (Object.keys(body).length === 0) return { success: false, error: "Nenhuma alteração detectada." };

  try {
    const data = await httpClient<Event>(endpoints.events.update(eventId), { method: "PATCH", body });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível atualizar o evento.");
  }
}
