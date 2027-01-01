"use server";

import { z } from "zod";

import type { Payment } from "@/entities/payment";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { createPaymentPayloadSchema, type CreatePaymentPayload } from "../model";

const registerPaymentInput = z.object({
  eventPassengerId: actionId("Inscrição inválida."),
  payload: actionPayload(createPaymentPayloadSchema),
});

export async function registerPaymentAction(
  eventPassengerId: string,
  payload: CreatePaymentPayload,
): Promise<ActionResult<Payment>> {
  return runAction({
    schema: registerPaymentInput,
    input: { eventPassengerId, payload },
    handler: (input) =>
      httpClient<Payment>(endpoints.payments.create(input.eventPassengerId), { method: "POST", body: input.payload }),
    failureMessage: "Não foi possível registrar o pagamento.",
  });
}
