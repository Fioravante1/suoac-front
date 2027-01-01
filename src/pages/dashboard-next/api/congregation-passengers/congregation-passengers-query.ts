import "server-only";

import { z } from "zod";

import type { EventPassenger } from "@/entities/event-passenger";
import type { PaginatedResponse } from "@/shared/api/http-client";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { CongregationPassengers } from "../../model";

const LISTED_PASSENGERS = 6;

/** Os primeiros inscritos da congregação. RG e telefone, que a API manda, não chegam ao navegador. */
export async function fetchCongregationPassengers(
  eventId: string,
  congregationId: string,
): Promise<CongregationPassengers> {
  const params = new URLSearchParams({ page: "1", limit: String(LISTED_PASSENGERS), congregationId });
  const { data, meta } = await httpClient<PaginatedResponse<EventPassenger>>(
    `${endpoints.eventPassengers.list(eventId)}?${params.toString()}`,
  );

  return {
    total: meta.total,
    passengers: data.map(({ id, passenger, days, totalAmount, paidAmount, paymentStatus }) => ({
      id,
      name: passenger.name,
      days: days.map(({ eventDayId, date }) => ({ id: eventDayId, date })),
      totalAmount,
      paidAmount,
      paymentStatus,
    })),
  };
}

export const congregationPassengersHandler = createReadHandler(
  z.object({ eventId: readIdSchema, congregationId: readIdSchema }),
  ({ eventId, congregationId }) => fetchCongregationPassengers(eventId, congregationId),
);
