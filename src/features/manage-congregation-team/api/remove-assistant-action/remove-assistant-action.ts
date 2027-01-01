"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

export async function removeAssistantAction(congregationId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Congregação inválida."),
    input: congregationId,
    handler: (id) => httpClient<void>(endpoints.congregationTeam.removeAssistant(id), { method: "DELETE" }),
    failureMessage: "Não foi possível remover o acesso do assistente.",
  });
}
