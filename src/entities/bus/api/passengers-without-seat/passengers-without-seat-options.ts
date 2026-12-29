import { queryKeys } from "@/shared/api";

import { fetchPassengersWithoutSeat } from "./passengers-without-seat-query";

export function passengersWithoutSeatOptions(eventId: string, eventDayId: string, page: number) {
  return {
    queryKey: queryKeys.buses.withoutSeat(eventId, eventDayId, page),
    queryFn: () => fetchPassengersWithoutSeat(eventId, eventDayId, page),
    enabled: Boolean(eventId && eventDayId),
  } as const;
}
