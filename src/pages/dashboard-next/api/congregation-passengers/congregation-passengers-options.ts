import { queryKeys } from "@/shared/api";

import { fetchCongregationPassengers } from "./congregation-passengers-query";

export function congregationPassengersOptions(eventId: string, congregationId: string) {
  return {
    queryKey: queryKeys.dashboard.congregationPassengers(eventId, congregationId),
    queryFn: () => fetchCongregationPassengers(eventId, congregationId),
    enabled: Boolean(eventId && congregationId),
    throwOnError: false,
  } as const;
}
