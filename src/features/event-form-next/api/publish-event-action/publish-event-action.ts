"use server";

import { EVENT_STATUSES, type Event } from "@/entities/event";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

/** Abre as inscrições do rascunho. A resposta do `PATCH` vem sem os dias. */
export async function publishEventAction(eventId: string): Promise<ActionResult<Event>> {
  return runAction({
    schema: actionId("Evento inválido."),
    input: eventId,
    handler: (id) =>
      httpClient<Event>(endpoints.events.updateStatus(id), { method: "PATCH", body: { status: EVENT_STATUSES.OPEN } }),
    failureMessage: "Não foi possível abrir as inscrições.",
    withFieldErrors: true,
  });
}
