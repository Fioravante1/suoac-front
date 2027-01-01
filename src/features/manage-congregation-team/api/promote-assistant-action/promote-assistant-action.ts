"use server";

import { z } from "zod";

import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { promoteAssistantSchema, type PendingAssistantInvitation, type PromoteAssistantPayload } from "../../model";

const promoteAssistantInput = z.object({
  congregationId: actionId("Congregação inválida."),
  payload: actionPayload(promoteAssistantSchema),
});

export async function promoteAssistantAction(
  congregationId: string,
  payload: PromoteAssistantPayload,
): Promise<ActionResult<PendingAssistantInvitation>> {
  return runAction({
    schema: promoteAssistantInput,
    input: { congregationId, payload },
    handler: (input) =>
      httpClient<PendingAssistantInvitation>(endpoints.congregationTeam.promoteAssistant(input.congregationId), {
        method: "POST",
        body: input.payload,
      }),
    failureMessage: "Não foi possível enviar o convite ao assistente.",
  });
}
