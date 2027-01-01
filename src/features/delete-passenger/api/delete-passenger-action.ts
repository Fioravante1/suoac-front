"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

export async function deletePassengerAction(passengerId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Passageiro inválido."),
    input: passengerId,
    handler: (id) => httpClient<void>(endpoints.passengers.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível excluir o passageiro.",
  });
}
