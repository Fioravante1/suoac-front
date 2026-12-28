import { queryKeys } from "@/shared/api";

import { fetchCongregationDashboard } from "./congregation-dashboard-query";

export function congregationDashboardOptions(eventId: string, congregationId: string) {
  return {
    queryKey: queryKeys.dashboard.congregation(eventId, congregationId),
    queryFn: () => fetchCongregationDashboard(eventId, congregationId),
    enabled: Boolean(eventId && congregationId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
