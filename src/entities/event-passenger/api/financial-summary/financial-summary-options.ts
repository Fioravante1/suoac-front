import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { FinancialSummary } from "../../model";

export function financialSummaryOptions(eventId: string) {
  return {
    queryKey: queryKeys.financialSummary.byEvent(eventId),
    queryFn: () => fetchRead<FinancialSummary>(readPaths.events.financialSummary(eventId)),
    enabled: Boolean(eventId),
  } as const;
}
