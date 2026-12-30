import type { ApiSchemas, DtoFor } from "@/shared/api";

import type { EventPassenger, EventPassengersFinancialResponse } from "../model";

export type EventPassengerDto = DtoFor<EventPassenger, ApiSchemas["EventPassengerResponse"]>;

/** A lista de inscritos, com o resumo financeiro do evento. */
export type EventPassengerListDto = DtoFor<EventPassengersFinancialResponse, ApiSchemas["PaginatedPassengerResponse"]>;
