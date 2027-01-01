import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { EventRefundsSummary, Refund } from "../model";

export function refundsSummaryOptions(eventId: string) {
  return {
    queryKey: queryKeys.refunds.summary(eventId),
    queryFn: () => fetchRead<EventRefundsSummary>(readPaths.events.refundsSummary(eventId)),
    enabled: Boolean(eventId),
  } as const;
}

export function refundsListOptions(eventId: string, congregationId?: string) {
  return {
    queryKey: queryKeys.refunds.list(eventId, congregationId),
    queryFn: () => fetchRead<Refund[]>(readPaths.events.refunds(eventId, congregationId)),
    enabled: Boolean(eventId),
  } as const;
}
