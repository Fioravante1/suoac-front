import type { ApiSchemas } from "@/shared/api";

import { sortCongregationIds } from "../../model/event-congregations";
import type { EventFieldChanges } from "../../model/event-form-plan";
import type { EventFormValues } from "../../model/event-form-schema";

export type EventDayDto = ApiSchemas["CreateEventDayDto"];

/** `POST /circuits/:circuitId/events` com `days[]`; o local vai só como `venue`. */
export type CreateEventDto = ApiSchemas["CreateEventDto"] &
  Required<Pick<ApiSchemas["CreateEventDto"], "allCongregations" | "days">>;

/** `PATCH /events/:id`: só o que mudou. A API não aceita `type`. */
export type UpdateEventDto = ApiSchemas["UpdateEventDto"];

export type UpdateEventDayDto = ApiSchemas["UpdateEventDayDto"];

function toPrice(value: string): number {
  return Number(value.trim().replace(",", "."));
}

export function toEventDayDto(day: EventDayDto): EventDayDto {
  return { date: day.date, departureTime: day.departureTime, returnTime: day.returnTime };
}

/** Os dias vão em ordem de data, que é como a API os grava. */
export function toCreateEventDto(values: EventFormValues): CreateEventDto {
  const observations = values.observations?.trim();
  const days = values.days.map(toEventDayDto).sort((a, b) => a.date.localeCompare(b.date));

  return {
    title: values.title.trim(),
    type: values.type,
    ticketPrice: toPrice(values.ticketPrice),
    registrationDeadline: values.registrationDeadline,
    paymentDeadline: values.paymentDeadline,
    venue: values.venue.trim(),
    ...(observations ? { observations } : {}),
    allCongregations: values.allCongregations,
    ...(!values.allCongregations ? { congregationIds: sortCongregationIds(values.congregationIds) } : {}),
    days,
  };
}

export function toUpdateEventDto(fields: EventFieldChanges): UpdateEventDto {
  const dto: UpdateEventDto = {};

  if (fields.title !== undefined) dto.title = fields.title.trim();
  if (fields.venue !== undefined) dto.venue = fields.venue.trim();
  if (fields.ticketPrice !== undefined) dto.ticketPrice = toPrice(fields.ticketPrice);
  if (fields.registrationDeadline !== undefined) dto.registrationDeadline = fields.registrationDeadline;
  if (fields.paymentDeadline !== undefined) dto.paymentDeadline = fields.paymentDeadline;
  if (fields.observations !== undefined) dto.observations = fields.observations.trim();
  if (fields.allCongregations !== undefined) dto.allCongregations = fields.allCongregations;
  if (fields.allCongregations !== true && fields.congregationIds !== undefined) {
    dto.congregationIds = sortCongregationIds(fields.congregationIds);
  }

  return dto;
}
