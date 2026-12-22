"use server";

import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";

export async function deleteRefundAction(refundId: string): Promise<ActionResult<void>> {
  if (!refundId) return { success: false, error: "Devolução inválida." };

  try {
    await httpClient<void>(endpoints.refunds.delete(refundId), { method: "DELETE" });

    return { success: true, data: undefined };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível estornar a devolução.";

    return { success: false, error: message };
  }
}
