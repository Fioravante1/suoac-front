import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { CongregationDashboard } from "../../model";

export function congregationDashboardOptions(eventId: string, congregationId: string) {
  return {
    queryKey: queryKeys.dashboard.congregation(eventId, congregationId),
    queryFn: () => fetchRead<CongregationDashboard>(readPaths.events.congregationDashboard(eventId, congregationId)),
    enabled: Boolean(eventId && congregationId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
