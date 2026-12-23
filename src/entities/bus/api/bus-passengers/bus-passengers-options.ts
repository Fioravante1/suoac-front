import { queryKeys } from "@/shared/api";

import { fetchBusPassengers } from "./bus-passengers-query";

export function busPassengersOptions(busId: string) {
  return {
    queryKey: queryKeys.buses.passengers(busId),
    queryFn: () => fetchBusPassengers(busId),
    enabled: Boolean(busId),
  } as const;
}
