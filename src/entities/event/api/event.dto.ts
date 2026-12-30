import type { ApiSchemas, DtoFor } from "@/shared/api";

import type { Event, EventDayInEvent } from "../model";

/** Evento com os dias: detalhe, lista do circuito, evento atual, criacao e duplicacao. */
export type EventDto = DtoFor<Event, ApiSchemas["EventWithDaysResponse"]>;

/** Evento sem os dias: edicao, mudanca de status e cancelamento. */
export type EventWithoutDaysDto = DtoFor<Omit<Event, "days">, ApiSchemas["EventResponse"]>;

export type EventDayInEventDto = DtoFor<EventDayInEvent, ApiSchemas["EventDayResponse"]>;
