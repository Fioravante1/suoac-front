import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { EventOccupancy } from "../../model";

export function eventOccupancyOptions(eventId: string) {
  return {
    queryKey: queryKeys.buses.occupancy(eventId),
    queryFn: () => fetchRead<EventOccupancy>(readPaths.events.occupancy(eventId)),
    enabled: Boolean(eventId),
  } as const;
}
