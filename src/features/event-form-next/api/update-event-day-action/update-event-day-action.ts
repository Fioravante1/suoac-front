"use server";

import { z } from "zod";

import type { EventDayInEvent } from "@/entities/event";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { eventDayTimesSchema, TIME_MESSAGE } from "../../model/event-form-schema";
import type { UpdateEventDayDto } from "../event-form-dto";

const updateEventDayInput = z.object({
  dayId: actionId("Dia inválido."),
  times: actionPayload(eventDayTimesSchema, TIME_MESSAGE).refine(
    (times) => Object.keys(times).length > 0,
    "Nenhuma alteração detectada.",
  ),
});

/** Altera os horários de um dia ativo de evento em rascunho ou aberto. */
export async function updateEventDayAction(
  dayId: string,
  times: UpdateEventDayDto,
): Promise<ActionResult<EventDayInEvent>> {
  return runAction({
    schema: updateEventDayInput,
    input: { dayId, times },
    handler: (input) =>
      httpClient<EventDayInEvent>(endpoints.eventDays.update(input.dayId), { method: "PATCH", body: input.times }),
    failureMessage: "Não foi possível atualizar os horários.",
    withFieldErrors: true,
  });
}
