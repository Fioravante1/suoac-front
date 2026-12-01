"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";

/** Remove um dia do rascunho (`DELETE /event-days/:id`); a API recusa o último dia. */
export async function removeEventDayAction(dayId: string): Promise<EventFormActionResult> {
  if (!dayId) return { success: false, error: "Dia inválido." };

  try {
    await httpClient<void>(endpoints.eventDays.delete(dayId), { method: "DELETE" });

    return { success: true, data: undefined };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível remover o dia.");
  }
}
