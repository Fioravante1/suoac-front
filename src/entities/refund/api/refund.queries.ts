import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { EventRefundsSummary, Refund } from "../model";

export async function fetchRefundsSummary(eventId: string): Promise<EventRefundsSummary> {
  return httpClient<EventRefundsSummary>(endpoints.refunds.summary(eventId));
}

export async function fetchRefunds(eventId: string, congregationId?: string): Promise<Refund[]> {
  const basePath = endpoints.refunds.list(eventId);
  const path = congregationId ? `${basePath}?congregationId=${encodeURIComponent(congregationId)}` : basePath;
  return httpClient<Refund[]>(path);
}

export const refundsSummaryHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchRefundsSummary(eventId),
);

export const refundsListHandler = createReadHandler(
  z.object({ eventId: readIdSchema, congregationId: readIdSchema.optional() }),
  ({ eventId, congregationId }) => fetchRefunds(eventId, congregationId),
);
