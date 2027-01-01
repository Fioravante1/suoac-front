"use server";

import { z } from "zod";

import type { EventPassenger } from "@/entities/event-passenger";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { enrollPassengerPayloadSchema, type EnrollPassengerPayload } from "../model/enroll-passenger-schema";

const enrollPassengerInput = z.object({
  eventId: actionId("Evento inválido."),
  payload: actionPayload(enrollPassengerPayloadSchema),
});

export async function enrollPassengerAction(
  eventId: string,
  payload: EnrollPassengerPayload,
): Promise<ActionResult<EventPassenger>> {
  return runAction({
    schema: enrollPassengerInput,
    input: { eventId, payload },
    handler: (input) =>
      httpClient<EventPassenger>(endpoints.eventPassengers.create(input.eventId), {
        method: "POST",
        body: input.payload,
      }),
    failureMessage: "Não foi possível inscrever o passageiro.",
  });
}
