import { usesEventEndDate } from "@/entities/event";
import type { ApiSchemas } from "@/shared/api";

import type { CreateEventFormValues } from "../model";

type EventBody = ApiSchemas["CreateEventDto"];

/** O formato antigo da criacao: endereco completo e os dias por `date`, `endDate` e horarios. */
export type CreateEventDto = EventBody &
  Required<Pick<EventBody, "address" | "city" | "state" | "date" | "departureTime" | "returnTime">>;

export function mapCreateEventFormToDto(values: CreateEventFormValues): CreateEventDto {
  const observations = values.observations?.trim();
  const endDate = usesEventEndDate(values.type) ? values.endDate : undefined;

  return {
    title: values.title.trim(),
    type: values.type,
    ticketPrice: Number(values.ticketPrice.replace(",", ".")),
    registrationDeadline: values.registrationDeadline,
    paymentDeadline: values.paymentDeadline,
    venue: values.venue.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    state: values.state.trim().toUpperCase(),
    date: values.date,
    ...(endDate ? { endDate } : {}),
    departureTime: values.departureTime,
    returnTime: values.returnTime,
    ...(observations ? { observations } : {}),
  };
}
