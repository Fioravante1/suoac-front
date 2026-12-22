"use server";

import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";

export async function removeAssistantAction(congregationId: string): Promise<ActionResult<void>> {
  if (!congregationId) return { success: false, error: "Congregação inválida." };

  try {
    await httpClient<void>(endpoints.congregationTeam.removeAssistant(congregationId), { method: "DELETE" });

    return { success: true, data: undefined };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível remover o acesso do assistente.";

    return { success: false, error: message };
  }
}
