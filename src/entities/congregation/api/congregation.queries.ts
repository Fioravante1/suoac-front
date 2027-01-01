import "server-only";

import { z } from "zod";

import { httpClient, endpoints } from "@/shared/api/http-client";

import type { PaginatedResponse } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema, readPageSchema } from "@/shared/api/read-handler";

import type { Congregation, CongregationEventStatus } from "../model/congregation";

export async function fetchCongregations(
  circuitId: string,
  page: number = 1,
  limit: number = 10,
): Promise<PaginatedResponse<Congregation>> {
  const url = `${endpoints.congregations.list(circuitId)}?page=${page}&limit=${limit}`;

  return httpClient<PaginatedResponse<Congregation>>(url);
}

const SELECT_PAGE_LIMIT = 100;
/** A API aceita até 200 congregações participantes por evento (`ArrayMaxSize(200)`). */
const MAX_SELECT_PAGES = 2;

/**
 * Busca todas as congregações ativas do circuito para seletores (1 chamada até 100, 2 até 200).
 * Mantém o formato `PaginatedResponse` para compatibilidade com os consumidores existentes.
 */
export async function fetchAllCircuitCongregations(circuitId: string): Promise<PaginatedResponse<Congregation>> {
  const first = await fetchCongregations(circuitId, 1, SELECT_PAGE_LIMIT);

  if (first.meta.totalPages <= 1) return first;

  const extraPageCount = Math.min(first.meta.totalPages, MAX_SELECT_PAGES) - 1;
  const extraPages = await Promise.all(
    Array.from({ length: extraPageCount }, (_, index) => fetchCongregations(circuitId, index + 2, SELECT_PAGE_LIMIT)),
  );
  const data = [first, ...extraPages].flatMap((page) => page.data);

  return {
    data,
    meta: { ...first.meta, page: 1, limit: data.length, totalPages: 1 },
  };
}

export async function fetchCongregation(id: string): Promise<Congregation> {
  return httpClient<Congregation>(endpoints.congregations.detail(id));
}

/** A situação da lista de cada congregação do circuito no evento. Só os papéis do circuito leem. */
export async function fetchCongregationEventStatuses(eventId: string): Promise<CongregationEventStatus[]> {
  return httpClient<CongregationEventStatus[]>(endpoints.events.congregationStatuses(eventId));
}

/** A situação individual da lista; a API restringe o escopo de congregação. */
export async function fetchCongregationEventStatus(
  eventId: string,
  congregationId: string,
): Promise<CongregationEventStatus> {
  return httpClient<CongregationEventStatus>(endpoints.events.congregationStatus(eventId, congregationId));
}

export const congregationListHandler = createReadHandler(
  z.object({ circuitId: readIdSchema, page: readPageSchema }),
  ({ circuitId, page }) => fetchCongregations(circuitId, page),
);

export const selectableCongregationsHandler = createReadHandler(
  z.object({ circuitId: readIdSchema }),
  ({ circuitId }) => fetchAllCircuitCongregations(circuitId),
);

export const congregationHandler = createReadHandler(z.object({ congregationId: readIdSchema }), ({ congregationId }) =>
  fetchCongregation(congregationId),
);

export const congregationEventStatusesHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchCongregationEventStatuses(eventId),
);

export const congregationEventStatusHandler = createReadHandler(
  z.object({ eventId: readIdSchema, congregationId: readIdSchema }),
  ({ eventId, congregationId }) => fetchCongregationEventStatus(eventId, congregationId),
);
