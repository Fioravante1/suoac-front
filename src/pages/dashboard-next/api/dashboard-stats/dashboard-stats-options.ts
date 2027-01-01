import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { DashboardStats } from "../../model";

export function dashboardStatsOptions(eventId: string) {
  return {
    queryKey: queryKeys.dashboard.stats(eventId),
    queryFn: () => fetchRead<DashboardStats>(readPaths.events.stats(eventId)),
    enabled: Boolean(eventId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
