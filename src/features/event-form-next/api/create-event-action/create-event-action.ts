"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { Event } from "@/entities/event";

import { eventFormSchema, type EventFormValues } from "../../model/event-form-schema";
import { toEventFormFailure, type EventFormActionResult } from "../action-failure";
import { toCreateEventDto } from "../event-form-dto";

export async function createEventAction(
  circuitId: string,
  values: EventFormValues,
): Promise<EventFormActionResult<Event>> {
  if (!circuitId) return { success: false, error: "Circuito inválido." };

  const parsed = eventFormSchema.safeParse(values);

  if (!parsed.success) {
    return { success: false, error: "Revise os campos destacados e tente novamente." };
  }

  try {
    const data = await httpClient<Event>(endpoints.events.create(circuitId), {
      method: "POST",
      body: { ...toCreateEventDto(parsed.data) },
    });

    return { success: true, data };
  } catch (error) {
    return toEventFormFailure(error, "Não foi possível criar o evento.");
  }
}
