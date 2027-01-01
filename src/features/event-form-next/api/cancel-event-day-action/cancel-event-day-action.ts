"use server";

import type { EventDayInEvent } from "@/entities/event";
import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

/** Cancela um dia de evento aberto; no último dia ativo a API cancela o evento junto. */
export async function cancelEventDayAction(dayId: string): Promise<ActionResult<EventDayInEvent>> {
  return runAction({
    schema: actionId("Dia inválido."),
    input: dayId,
    handler: (id) => httpClient<EventDayInEvent>(endpoints.eventDays.cancel(id), { method: "PATCH" }),
    failureMessage: "Não foi possível cancelar o dia.",
    withFieldErrors: true,
  });
}
