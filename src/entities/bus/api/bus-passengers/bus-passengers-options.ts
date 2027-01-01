import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { BusBoarding } from "../../model";

export function busPassengersOptions(busId: string) {
  return {
    queryKey: queryKeys.buses.passengers(busId),
    queryFn: () => fetchRead<BusBoarding>(readPaths.buses.passengers(busId)),
    enabled: Boolean(busId),
  } as const;
}
