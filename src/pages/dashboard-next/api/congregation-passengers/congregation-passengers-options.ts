import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { CongregationPassengers } from "../../model";

export function congregationPassengersOptions(eventId: string, congregationId: string) {
  return {
    queryKey: queryKeys.dashboard.congregationPassengers(eventId, congregationId),
    queryFn: () => fetchRead<CongregationPassengers>(readPaths.events.congregationPassengers(eventId, congregationId)),
    enabled: Boolean(eventId && congregationId),
    throwOnError: false,
  } as const;
}
