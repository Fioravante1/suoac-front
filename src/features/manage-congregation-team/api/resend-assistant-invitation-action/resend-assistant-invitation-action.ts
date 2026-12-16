"use server";

import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";

import type { PendingAssistantInvitation } from "../../model";

export async function resendAssistantInvitationAction(
  congregationId: string,
): Promise<ActionResult<PendingAssistantInvitation>> {
  if (!congregationId) return { success: false, error: "Congregação inválida." };

  try {
    const data = await httpClient<PendingAssistantInvitation>(
      endpoints.congregationTeam.resendInvitation(congregationId),
      { method: "POST" },
    );

    return { success: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível reenviar o convite.";

    return { success: false, error: message };
  }
}
