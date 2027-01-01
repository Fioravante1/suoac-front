"use server";

import { EVENT_STATUSES, type Event, type EventStatus } from "@/entities/event";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

async function transitionRegistrations(
  eventId: string,
  status: EventStatus,
  failureMessage: string,
): Promise<ActionResult<Event>> {
  return runAction({
    schema: actionId("Evento inválido."),
    input: eventId,
    handler: (id) => httpClient<Event>(endpoints.events.updateStatus(id), { method: "PATCH", body: { status } }),
    failureMessage,
  });
}

/** Encerra as inscrições antes do prazo: `OPEN -> CLOSED`. */
export async function closeRegistrationsAction(eventId: string): Promise<ActionResult<Event>> {
  return transitionRegistrations(eventId, EVENT_STATUSES.CLOSED, "Não foi possível encerrar as inscrições.");
}

/** Reabre as inscrições encerradas antes do prazo: `CLOSED -> OPEN`. Depois do prazo, a API recusa. */
export async function reopenRegistrationsAction(eventId: string): Promise<ActionResult<Event>> {
  return transitionRegistrations(eventId, EVENT_STATUSES.OPEN, "Não foi possível reabrir as inscrições.");
}
