import { queryKeys } from "@/shared/api";

import { fetchEvents } from "./event.queries";

export function eventListOptions(circuitId: string, page: number) {
  return {
    queryKey: queryKeys.events.list(circuitId, page),
    queryFn: () => fetchEvents(circuitId, page),
    enabled: Boolean(circuitId),
  } as const;
}
