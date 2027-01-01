"use server";

import type { Event } from "@/entities/event";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

/** Cancela o evento aberto: todos os dias e as inscrições. */
export async function cancelEventAction(eventId: string): Promise<ActionResult<Event>> {
  return runAction({
    schema: actionId("Evento inválido."),
    input: eventId,
    handler: (id) => httpClient<Event>(endpoints.events.cancel(id), { method: "PATCH" }),
    failureMessage: "Não foi possível cancelar o evento.",
    withFieldErrors: true,
  });
}
