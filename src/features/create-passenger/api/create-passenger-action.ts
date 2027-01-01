"use server";

import { z } from "zod";

import {
  normalizePassengerFormValues,
  passengerFormSchema,
  type Passenger,
  type PassengerFormValues,
} from "@/entities/passenger";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

const createPassengerInput = z.object({
  congregationId: actionId("Congregação inválida."),
  values: actionPayload(passengerFormSchema),
});

export async function createPassengerAction(
  congregationId: string,
  values: PassengerFormValues,
): Promise<ActionResult<Passenger>> {
  return runAction({
    schema: createPassengerInput,
    input: { congregationId, values },
    handler: (input) =>
      httpClient<Passenger>(endpoints.passengers.create(input.congregationId), {
        method: "POST",
        body: normalizePassengerFormValues(input.values),
      }),
    failureMessage: "Não foi possível criar o passageiro.",
  });
}
