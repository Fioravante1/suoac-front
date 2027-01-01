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

const updatePassengerInput = z.object({
  id: actionId("Passageiro inválido."),
  values: actionPayload(passengerFormSchema),
});

export async function updatePassengerAction(id: string, values: PassengerFormValues): Promise<ActionResult<Passenger>> {
  return runAction({
    schema: updatePassengerInput,
    input: { id, values },
    handler: (input) =>
      httpClient<Passenger>(endpoints.passengers.update(input.id), {
        method: "PATCH",
        body: normalizePassengerFormValues(input.values),
      }),
    failureMessage: "Não foi possível atualizar o passageiro.",
  });
}
