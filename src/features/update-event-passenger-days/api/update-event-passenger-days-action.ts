"use server";

import { z } from "zod";

import type { EventPassenger } from "@/entities/event-passenger";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

const DAYS_MESSAGE = "Selecione pelo menos um dia.";

const updateDaysInput = z.object({
  eventPassengerId: actionId("Inscrição inválida."),
  dayIds: z.array(z.string({ error: DAYS_MESSAGE }), { error: DAYS_MESSAGE }).min(1, DAYS_MESSAGE),
});

export async function updateEventPassengerDaysAction(
  eventPassengerId: string,
  dayIds: string[],
): Promise<ActionResult<EventPassenger>> {
  return runAction({
    schema: updateDaysInput,
    input: { eventPassengerId, dayIds },
    handler: (input) =>
      httpClient<EventPassenger>(endpoints.eventPassengers.updateDays(input.eventPassengerId), {
        method: "PATCH",
        body: { dayIds: input.dayIds },
      }),
    failureMessage: "Não foi possível atualizar os dias.",
  });
}
