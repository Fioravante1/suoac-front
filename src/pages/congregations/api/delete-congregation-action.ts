"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

export async function deleteCongregationAction(congregationId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Congregação inválida."),
    input: congregationId,
    handler: (id) => httpClient<void>(endpoints.congregations.delete(id), { method: "DELETE" }),
    failureMessage: "Erro ao excluir congregação.",
  });
}
