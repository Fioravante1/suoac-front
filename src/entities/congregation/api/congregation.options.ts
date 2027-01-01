import { fetchRead, queryKeys, readPaths, type PaginatedResponse } from "@/shared/api";

import type { Congregation, CongregationEventStatus } from "../model/congregation";

export function congregationListOptions(circuitId: string, page: number) {
  return {
    queryKey: queryKeys.congregations.list(circuitId, page),
    queryFn: () => fetchRead<PaginatedResponse<Congregation>>(readPaths.circuits.congregations(circuitId, page)),
    enabled: Boolean(circuitId),
  } as const;
}

export function congregationSelectOptions(circuitId: string) {
  return {
    queryKey: queryKeys.congregations.select(circuitId),
    queryFn: () => fetchRead<PaginatedResponse<Congregation>>(readPaths.circuits.selectableCongregations(circuitId)),
    enabled: Boolean(circuitId),
  } as const;
}

export function congregationDetailOptions(id: string) {
  return {
    queryKey: queryKeys.congregations.detail(id),
    queryFn: () => fetchRead<Congregation>(readPaths.congregations.detail(id)),
    enabled: Boolean(id),
  } as const;
}

export function congregationEventStatusesOptions(eventId: string) {
  return {
    queryKey: queryKeys.congregations.eventStatuses(eventId),
    queryFn: () => fetchRead<CongregationEventStatus[]>(readPaths.events.congregationStatuses(eventId)),
    enabled: Boolean(eventId),
  } as const;
}

export function congregationEventStatusOptions(eventId: string, congregationId: string) {
  return {
    queryKey: queryKeys.congregations.eventStatus(eventId, congregationId),
    queryFn: () => fetchRead<CongregationEventStatus>(readPaths.events.congregationStatus(eventId, congregationId)),
    enabled: Boolean(eventId && congregationId),
  } as const;
}
