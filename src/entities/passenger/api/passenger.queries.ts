import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { PaginatedResponse } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema, readPageSchema, readSearchSchema } from "@/shared/api/read-handler";

import type { Passenger } from "../model";

export async function fetchPassengers(
  congregationId: string,
  page: number = 1,
  limit: number = 10,
  search: string = "",
): Promise<PaginatedResponse<Passenger>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const trimmedSearch = search.trim();

  if (trimmedSearch) {
    params.set("q", trimmedSearch);
    return httpClient<PaginatedResponse<Passenger>>(`${endpoints.passengers.search(congregationId)}?${params}`);
  }

  return httpClient<PaginatedResponse<Passenger>>(`${endpoints.passengers.list(congregationId)}?${params}`);
}

export async function fetchCircuitPassengers(
  circuitId: string,
  page: number = 1,
  limit: number = 10,
  search: string = "",
  congregationId: string = "",
): Promise<PaginatedResponse<Passenger>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const trimmedSearch = search.trim();

  if (trimmedSearch) {
    params.set("q", trimmedSearch);
  }

  if (congregationId) {
    params.set("congregationId", congregationId);
  }

  return httpClient<PaginatedResponse<Passenger>>(`${endpoints.passengers.listByCircuit(circuitId)}?${params}`);
}

const PAGE_LIMIT = 10;

export const passengerListHandler = createReadHandler(
  z.object({ congregationId: readIdSchema, page: readPageSchema, search: readSearchSchema }),
  ({ congregationId, page, search }) => fetchPassengers(congregationId, page, PAGE_LIMIT, search),
);

export const passengerListByCircuitHandler = createReadHandler(
  z.object({
    circuitId: readIdSchema,
    page: readPageSchema,
    search: readSearchSchema,
    congregationId: readIdSchema.optional(),
  }),
  ({ circuitId, page, search, congregationId }) =>
    fetchCircuitPassengers(circuitId, page, PAGE_LIMIT, search, congregationId),
);
