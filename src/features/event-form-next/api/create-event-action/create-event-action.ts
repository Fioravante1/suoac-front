"use server";

import { z } from "zod";

import type { Event } from "@/entities/event";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { eventFormSchema, type EventFormValues } from "../../model/event-form-schema";
import { toCreateEventDto } from "../event-form-dto";

const createEventInput = z.object({
  circuitId: actionId("Circuito inválido."),
  values: actionPayload(eventFormSchema),
});

export async function createEventAction(circuitId: string, values: EventFormValues): Promise<ActionResult<Event>> {
  return runAction({
    schema: createEventInput,
    input: { circuitId, values },
    handler: (input) =>
      httpClient<Event>(endpoints.events.create(input.circuitId), {
        method: "POST",
        body: { ...toCreateEventDto(input.values) },
      }),
    failureMessage: "Não foi possível criar o evento.",
    withFieldErrors: true,
  });
}
