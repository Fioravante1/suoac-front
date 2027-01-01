"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

/** Exclui o rascunho. */
export async function deleteEventAction(eventId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Evento inválido."),
    input: eventId,
    handler: (id) => httpClient<void>(endpoints.events.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível excluir o evento.",
    withFieldErrors: true,
  });
}
