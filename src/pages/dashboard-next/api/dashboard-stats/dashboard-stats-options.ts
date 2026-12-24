import { queryKeys } from "@/shared/api";

import { fetchDashboardStats } from "./dashboard-stats-query";

export function dashboardStatsOptions(eventId: string) {
  return {
    queryKey: queryKeys.dashboard.stats(eventId),
    queryFn: () => fetchDashboardStats(eventId),
    enabled: Boolean(eventId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
