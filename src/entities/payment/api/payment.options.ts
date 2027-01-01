import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { Payment } from "../model";

export function paymentListOptions(eventPassengerId: string) {
  return {
    queryKey: queryKeys.payments.list(eventPassengerId),
    queryFn: () => fetchRead<Payment[]>(readPaths.eventPassengers.payments(eventPassengerId)),
    enabled: Boolean(eventPassengerId),
  } as const;
}
