import { queryKeys } from "@/shared/api";

import { fetchEventOccupancy } from "./bus-occupancy-query";

export function eventOccupancyOptions(eventId: string) {
  return {
    queryKey: queryKeys.buses.occupancy(eventId),
    queryFn: () => fetchEventOccupancy(eventId),
    enabled: Boolean(eventId),
  } as const;
}
