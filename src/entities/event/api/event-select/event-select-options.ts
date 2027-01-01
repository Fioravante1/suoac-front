import { fetchRead, queryKeys, readPaths, type PaginatedResponse } from "@/shared/api";

import type { Event } from "../../model";

export function eventSelectOptions(circuitId: string) {
  return {
    queryKey: queryKeys.events.select(circuitId),
    queryFn: () => fetchRead<PaginatedResponse<Event>>(readPaths.circuits.selectableEvents(circuitId)),
    enabled: Boolean(circuitId),
  } as const;
}
