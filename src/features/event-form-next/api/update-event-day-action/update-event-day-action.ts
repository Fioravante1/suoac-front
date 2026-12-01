"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { EventDayInEvent } from "@/entities/event";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";
import type { UpdateEventDayDto } from "../event-form-dto";

const TIME_REGEX = /^\d{2}:\d{2}$/;

/** Altera os horários de um dia ativo de evento em rascunho ou aberto. */
export async function updateEventDayAction(
  dayId: string,
  times: UpdateEventDayDto,
): Promise<EventFormActionResult<EventDayInEvent>> {
  if (!dayId) return { success: false, error: "Dia inválido." };

  const hasInvalidTime = Object.values(times).some((time) => !TIME_REGEX.test(time));

  if (hasInvalidTime) return { success: false, error: "Informe um horário no formato HH:mm." };
  if (Object.keys(times).length === 0) return { success: false, error: "Nenhuma alteração detectada." };

  try {
    const data = await httpClient<EventDayInEvent>(endpoints.eventDays.update(dayId), {
      method: "PATCH",
      body: { ...times },
    });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível atualizar os horários.");
  }
}
