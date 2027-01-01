"use server";

import { z } from "zod";

import type { EventDayInEvent } from "@/entities/event";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { eventDayPayloadSchema } from "../../model/event-form-schema";
import type { EventDayDto } from "../event-form-dto";

const addEventDayInput = z.object({ eventId: actionId("Evento inválido."), day: actionPayload(eventDayPayloadSchema) });

/** Acrescenta um dia ao evento em rascunho ou aberto (`POST /events/:eventId/days`). */
export async function addEventDayAction(eventId: string, day: EventDayDto): Promise<ActionResult<EventDayInEvent>> {
  return runAction({
    schema: addEventDayInput,
    input: { eventId, day },
    handler: (input) =>
      httpClient<EventDayInEvent>(endpoints.eventDays.create(input.eventId), { method: "POST", body: input.day }),
    failureMessage: "Não foi possível acrescentar o dia.",
    withFieldErrors: true,
  });
}
