"use server";

import { actionId, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

/** Remove um dia do rascunho (`DELETE /event-days/:id`); a API recusa o último dia. */
export async function removeEventDayAction(dayId: string): Promise<ActionResult> {
  return runAction({
    schema: actionId("Dia inválido."),
    input: dayId,
    handler: (id) => httpClient<void>(endpoints.eventDays.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível remover o dia.",
    withFieldErrors: true,
  });
}
