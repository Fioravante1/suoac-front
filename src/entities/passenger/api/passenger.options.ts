import { fetchRead, queryKeys, readPaths, type PaginatedResponse } from "@/shared/api";

import type { Passenger } from "../model";

import { fetchPassenger } from "./passenger-detail.queries";

export function passengerListOptions(congregationId: string, page: number, search: string) {
  return {
    queryKey: queryKeys.passengers.list(congregationId, page, search.trim()),
    queryFn: () =>
      fetchRead<PaginatedResponse<Passenger>>(readPaths.congregations.passengers(congregationId, { page, search })),
    enabled: Boolean(congregationId),
  } as const;
}

export function passengerListByCircuitOptions(circuitId: string, page: number, search: string, congregationId: string) {
  return {
    queryKey: queryKeys.passengers.listByCircuit(circuitId, page, search.trim(), congregationId),
    queryFn: () =>
      fetchRead<PaginatedResponse<Passenger>>(
        readPaths.circuits.passengers(circuitId, { page, search, congregationId }),
      ),
    enabled: Boolean(circuitId),
  } as const;
}

export function passengerDetailOptions(id: string) {
  return {
    queryKey: queryKeys.passengers.detail(id),
    queryFn: () => fetchPassenger(id),
    enabled: Boolean(id),
  } as const;
}
