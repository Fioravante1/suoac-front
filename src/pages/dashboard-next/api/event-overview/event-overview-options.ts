import { queryKeys } from "@/shared/api";

import { fetchEventOverview } from "./event-overview-query";

export function eventOverviewOptions(eventId: string) {
  return {
    queryKey: queryKeys.dashboard.overview(eventId),
    queryFn: () => fetchEventOverview(eventId),
    enabled: Boolean(eventId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
