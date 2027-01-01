import { fetchRead, queryKeys, readPaths, type PaginatedResponse } from "@/shared/api";

import type { EventPassenger, PaymentStatus } from "../model";

import { fetchEventPassengersFinancial } from "./event-passenger-financial.queries";

export function eventPassengerListOptions(eventId: string, page: number) {
  return {
    queryKey: queryKeys.eventPassengers.list(eventId, page),
    queryFn: () => fetchRead<PaginatedResponse<EventPassenger>>(readPaths.events.passengers(eventId, page)),
    enabled: Boolean(eventId),
  } as const;
}

export function eventPassengersFinancialOptions(eventId: string, page: number, paymentStatus?: PaymentStatus) {
  return {
    queryKey: queryKeys.eventPassengers.financialList(eventId, page, paymentStatus ?? "ALL"),
    queryFn: () => fetchEventPassengersFinancial(eventId, page, paymentStatus),
    enabled: Boolean(eventId),
  } as const;
}

export function eventPassengerDetailOptions(id: string) {
  return {
    queryKey: queryKeys.eventPassengers.detail(id),
    queryFn: () => fetchRead<EventPassenger>(readPaths.eventPassengers.detail(id)),
    enabled: Boolean(id),
  } as const;
}
