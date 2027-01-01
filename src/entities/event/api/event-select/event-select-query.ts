import "server-only";

import { z } from "zod";

import { endpoints, httpClient, type PaginatedResponse } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { Event } from "../../model";

/**
 * Limite de eventos carregados para popular seletores (dropdowns). Espelha o padrão de
 * `congregationSelectOptions`. Assume que um circuito não terá mais de 100 eventos no horizonte do
 * MVP (eventos são sazonais). Se esse limite deixar de valer, migrar para um endpoint dedicado de
 * seleção ou um seletor com busca/paginação sob demanda.
 */
const SELECT_LIMIT = 100;

/** Os eventos do circuito para seletores, numa página só. */
export async function fetchSelectableEvents(circuitId: string): Promise<PaginatedResponse<Event>> {
  return httpClient<PaginatedResponse<Event>>(`${endpoints.events.list(circuitId)}?page=1&limit=${SELECT_LIMIT}`);
}

export const selectableEventsHandler = createReadHandler(z.object({ circuitId: readIdSchema }), ({ circuitId }) =>
  fetchSelectableEvents(circuitId),
);
