"use server";

import { z } from "zod";

import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { ADD_BUSES_ERRORS, addBusesPayloadSchema, type AddBusesPayload } from "../../model";

/** O que a tela usa do ônibus criado; a ocupação recarregada traz o resto. */
interface CreatedBusDto {
  id: string;
}

const addBusesInput = z.object({
  eventId: actionId("Evento inválido."),
  payload: actionPayload(addBusesPayloadSchema),
});

/** Só a recusa da API garante que nada foi gravado. Sem resposta ou com 5xx, não dá para saber. */
function describeFailure(error: unknown): string {
  const isRefusal = error instanceof HttpError && error.status < 500;

  return isRefusal ? error.message : ADD_BUSES_ERRORS.UNCONFIRMED;
}

/** Cadastra os ônibus nos dias escolhidos e devolve quantos foram criados. */
export async function addBusesAction(eventId: string, payload: AddBusesPayload): Promise<ActionResult<number>> {
  return runAction({
    schema: addBusesInput,
    input: { eventId, payload },
    handler: async (input) => {
      const buses = await httpClient<CreatedBusDto[]>(endpoints.buses.create(input.eventId), {
        method: "POST",
        body: input.payload,
      });
      return buses.length;
    },
    failureMessage: describeFailure,
  });
}
