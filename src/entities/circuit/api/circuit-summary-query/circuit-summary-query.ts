import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { CircuitSummary } from "../../model";

/**
 * Busca as contagens do circuito, autorizadas no backend somente para seus gestores.
 */
export async function fetchCircuitSummary(circuitId: string): Promise<CircuitSummary> {
  return httpClient<CircuitSummary>(endpoints.circuits.summary(circuitId));
}

export const circuitSummaryHandler = createReadHandler(z.object({ circuitId: readIdSchema }), ({ circuitId }) =>
  fetchCircuitSummary(circuitId),
);
