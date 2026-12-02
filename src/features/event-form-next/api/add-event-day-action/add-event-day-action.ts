"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { EventDayInEvent } from "@/entities/event";

import { toEventFormFailure, type EventFormActionResult } from "../action-failure";
import { toEventDayDto, type EventDayDto } from "../event-form-dto";

/** Acrescenta um dia ao evento em rascunho ou aberto (`POST /events/:eventId/days`). */
export async function addEventDayAction(
  eventId: string,
  day: EventDayDto,
): Promise<EventFormActionResult<EventDayInEvent>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    const data = await httpClient<EventDayInEvent>(endpoints.eventDays.create(eventId), {
      method: "POST",
      body: { ...toEventDayDto(day) },
    });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível acrescentar o dia.");
  }
}
