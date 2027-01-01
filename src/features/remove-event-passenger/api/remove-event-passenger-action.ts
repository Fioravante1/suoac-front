"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

export async function removeEventPassengerAction(eventPassengerId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Inscrição inválida."),
    input: eventPassengerId,
    handler: (id) => httpClient<void>(endpoints.eventPassengers.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível remover a inscrição.",
  });
}
