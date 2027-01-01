import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { CircuitSummary } from "../../model";

/**
 * Isola as contagens por circuito e deixa falhas com o card, que oferece nova tentativa.
 */
export function circuitSummaryOptions(circuitId: string) {
  return {
    queryKey: queryKeys.circuits.summary(circuitId),
    queryFn: () => fetchRead<CircuitSummary>(readPaths.circuits.summary(circuitId)),
    enabled: Boolean(circuitId),
    throwOnError: false,
  } as const;
}
