import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { FinancialSummary } from "../../model";

import { mapFinancialSummary, type FinancialSummaryDto } from "./financial-summary.dto";

/**
 * Busca o resumo financeiro do evento. O backend resolve o escopo pelo JWT (circuito vê todas as
 * congregações; congregação vê apenas a própria).
 */
export async function fetchFinancialSummary(eventId: string): Promise<FinancialSummary> {
  const dto = await httpClient<FinancialSummaryDto>(endpoints.events.financialSummary(eventId));

  return mapFinancialSummary(dto);
}

export const financialSummaryHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchFinancialSummary(eventId),
);
