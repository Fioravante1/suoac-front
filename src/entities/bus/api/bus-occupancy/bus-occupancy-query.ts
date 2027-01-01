import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { EventOccupancy } from "../../model";

import { mapEventOccupancy, type EventOccupancyDto } from "./bus-occupancy.dto";

/** A ocupação do evento por dia e por ônibus. Só os papéis do circuito leem. */
export async function fetchEventOccupancy(eventId: string): Promise<EventOccupancy> {
  const dto = await httpClient<EventOccupancyDto>(endpoints.buses.occupancy(eventId));

  return mapEventOccupancy(dto);
}

export const eventOccupancyHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchEventOccupancy(eventId),
);
