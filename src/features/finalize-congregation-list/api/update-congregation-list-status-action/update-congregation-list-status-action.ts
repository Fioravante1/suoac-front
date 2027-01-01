"use server";

import { z } from "zod";

import {
  CONGREGATION_LIST_STATUSES,
  type CongregationEventStatus,
  type CongregationListStatus,
} from "@/entities/congregation";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

const INVALID_LIST_MESSAGE = "Lista inválida.";

const listStatusInput = z.object({
  eventId: actionId(INVALID_LIST_MESSAGE),
  congregationId: actionId(INVALID_LIST_MESSAGE),
  status: z.enum(CONGREGATION_LIST_STATUSES, { error: INVALID_LIST_MESSAGE }),
});

/** Finaliza ou reabre a lista sem perder a mensagem de regra de negócio da API. */
export async function updateCongregationListStatusAction(
  eventId: string,
  congregationId: string,
  status: CongregationListStatus,
): Promise<ActionResult<CongregationEventStatus>> {
  return runAction({
    schema: listStatusInput,
    input: { eventId, congregationId, status },
    handler: (input) =>
      httpClient<CongregationEventStatus>(endpoints.events.congregationStatus(input.eventId, input.congregationId), {
        method: "PATCH",
        body: { status: input.status },
      }),
    failureMessage: "Não foi possível atualizar a lista.",
  });
}
