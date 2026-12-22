"use server";

import type { Refund } from "@/entities/refund";
import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";

import type { CreateRefundPayload } from "../../model";

export async function registerRefundAction(
  eventId: string,
  payload: CreateRefundPayload,
): Promise<ActionResult<Refund>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    const data = await httpClient<Refund>(endpoints.refunds.create(eventId), {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
    });

    return { success: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível registrar a devolução.";

    return { success: false, error: message };
  }
}
