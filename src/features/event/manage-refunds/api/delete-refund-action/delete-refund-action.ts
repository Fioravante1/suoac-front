"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

export async function deleteRefundAction(refundId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Devolução inválida."),
    input: refundId,
    handler: (id) => httpClient<void>(endpoints.refunds.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível estornar a devolução.",
  });
}
