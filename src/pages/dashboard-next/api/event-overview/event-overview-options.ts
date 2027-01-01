import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { EventOverview } from "../../model";

export function eventOverviewOptions(eventId: string) {
  return {
    queryKey: queryKeys.dashboard.overview(eventId),
    queryFn: () => fetchRead<EventOverview>(readPaths.events.overview(eventId)),
    enabled: Boolean(eventId),
    // Cada bloco trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
