import { fetchRead, queryKeys, readPaths, type PaginatedResponse } from "@/shared/api";

import type { PassengerWithoutSeat } from "../../model";

export function passengersWithoutSeatOptions(eventId: string, eventDayId: string, page: number) {
  return {
    queryKey: queryKeys.buses.withoutSeat(eventId, eventDayId, page),
    queryFn: () =>
      fetchRead<PaginatedResponse<PassengerWithoutSeat>>(
        readPaths.events.passengersWithoutSeat(eventId, eventDayId, page),
      ),
    enabled: Boolean(eventId && eventDayId),
  } as const;
}
