"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { EventOverview } from "../../model";

import { mapEventOverview, type EventOverviewDto } from "./event-overview.dto";

/** O ranking de pagamento e as pendências do evento. Só os papéis do circuito leem. */
export async function fetchEventOverview(eventId: string): Promise<EventOverview> {
  const dto = await httpClient<EventOverviewDto>(endpoints.events.overview(eventId));

  return mapEventOverview(dto);
}
