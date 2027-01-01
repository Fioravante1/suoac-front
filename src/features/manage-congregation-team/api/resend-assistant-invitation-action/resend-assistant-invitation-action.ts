"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import type { PendingAssistantInvitation } from "../../model";

export async function resendAssistantInvitationAction(
  congregationId: string,
): Promise<ActionResult<PendingAssistantInvitation>> {
  return runAction({
    schema: actionId("Congregação inválida."),
    input: congregationId,
    handler: (id) =>
      httpClient<PendingAssistantInvitation>(endpoints.congregationTeam.resendInvitation(id), { method: "POST" }),
    failureMessage: "Não foi possível reenviar o convite.",
  });
}
