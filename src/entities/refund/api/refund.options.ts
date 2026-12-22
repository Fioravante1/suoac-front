import { queryKeys } from "@/shared/api";

import { fetchRefunds, fetchRefundsSummary } from "./refund.queries";

export function refundsSummaryOptions(eventId: string) {
  return {
    queryKey: queryKeys.refunds.summary(eventId),
    queryFn: () => fetchRefundsSummary(eventId),
    enabled: Boolean(eventId),
  } as const;
}

export function refundsListOptions(eventId: string, congregationId?: string) {
  return {
    queryKey: queryKeys.refunds.list(eventId, congregationId),
    queryFn: () => fetchRefunds(eventId, congregationId),
    enabled: Boolean(eventId),
  } as const;
}
