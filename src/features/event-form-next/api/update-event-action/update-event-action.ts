"use server";

import { z } from "zod";

import type { Event } from "@/entities/event";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import type { EventFieldChanges } from "../../model/event-form-plan";
import { eventFieldChangesSchema } from "../../model/event-form-schema";
import { toUpdateEventDto } from "../event-form-dto";

const updateEventInput = z.object({
  eventId: actionId("Evento inválido."),
  body: actionPayload(eventFieldChangesSchema)
    .transform(toUpdateEventDto)
    .refine((body) => Object.keys(body).length > 0, "Nenhuma alteração detectada."),
});

/** Salva os campos que mudaram; a resposta do `PATCH` vem sem os dias. */
export async function updateEventAction(eventId: string, fields: EventFieldChanges): Promise<ActionResult<Event>> {
  return runAction({
    schema: updateEventInput,
    input: { eventId, body: fields },
    handler: ({ eventId: id, body }) => httpClient<Event>(endpoints.events.update(id), { method: "PATCH", body }),
    failureMessage: "Não foi possível atualizar o evento.",
    withFieldErrors: true,
  });
}
