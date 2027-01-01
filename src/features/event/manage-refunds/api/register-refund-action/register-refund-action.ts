"use server";

import { z } from "zod";

import type { Refund } from "@/entities/refund";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { createRefundPayloadSchema, type CreateRefundPayload } from "../../model";

const registerRefundInput = z.object({
  eventId: actionId("Evento inválido."),
  payload: actionPayload(createRefundPayloadSchema),
});

export async function registerRefundAction(
  eventId: string,
  payload: CreateRefundPayload,
): Promise<ActionResult<Refund>> {
  return runAction({
    schema: registerRefundInput,
    input: { eventId, payload },
    handler: (input) =>
      httpClient<Refund>(endpoints.refunds.create(input.eventId), { method: "POST", body: input.payload }),
    failureMessage: "Não foi possível registrar a devolução.",
  });
}
