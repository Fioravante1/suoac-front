import "server-only";

import { z } from "zod";

import { EVENT_DAY_STATUSES, type EventDayStatus } from "@/entities/event";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { CongregationDashboard } from "../../model";

/** O que a página usa da resposta do dashboard; o resto dela é da tela antiga. */
interface CongregationDashboardDto {
  event: { days: { id: string; date: string; status: EventDayStatus; freeSeats: number | null }[] };
  stats: { totalPassengers: number; totalExpected: string };
  totalPendingPassengers: number;
  totalOutstanding: string;
  passengersByDay: { eventDayId: string; totalPassengers: number }[];
}

/**
 * Os números da congregação informada. Ela vai sempre na consulta: sem isso, a API escolheria por
 * quem tem mais de uma, e a página poderia divergir do topo do shell.
 */
export async function fetchCongregationDashboard(
  eventId: string,
  congregationId: string,
): Promise<CongregationDashboard> {
  const params = new URLSearchParams({ congregationId });
  const { event, stats, totalPendingPassengers, totalOutstanding, passengersByDay } =
    await httpClient<CongregationDashboardDto>(`${endpoints.events.dashboard(eventId)}?${params.toString()}`);

  return {
    totalPassengers: stats.totalPassengers,
    totalExpected: stats.totalExpected,
    totalOutstanding,
    pendingPassengers: totalPendingPassengers,
    days: event.days
      .filter(({ status }) => status === EVENT_DAY_STATUSES.ACTIVE)
      .map(({ id, date, freeSeats }) => ({
        id,
        date,
        passengers: passengersByDay.find(({ eventDayId }) => eventDayId === id)?.totalPassengers ?? null,
        freeSeats: freeSeats ?? null,
      })),
  };
}

export const congregationDashboardHandler = createReadHandler(
  z.object({ eventId: readIdSchema, congregationId: readIdSchema }),
  ({ eventId, congregationId }) => fetchCongregationDashboard(eventId, congregationId),
);
