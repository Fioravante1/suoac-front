"use server";

import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";

import type { PendingAssistantInvitation, PromoteAssistantPayload } from "../../model";

export async function promoteAssistantAction(
  congregationId: string,
  payload: PromoteAssistantPayload,
): Promise<ActionResult<PendingAssistantInvitation>> {
  if (!congregationId) return { success: false, error: "Congregação inválida." };

  try {
    const data = await httpClient<PendingAssistantInvitation>(
      endpoints.congregationTeam.promoteAssistant(congregationId),
      {
        method: "POST",
        body: payload as unknown as Record<string, unknown>,
      },
    );

    return { success: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar o convite ao assistente.";

    return { success: false, error: message };
  }
}
