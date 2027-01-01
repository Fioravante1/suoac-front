import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { Payment } from "../model";

export async function fetchPayments(eventPassengerId: string): Promise<Payment[]> {
  return httpClient<Payment[]>(endpoints.payments.list(eventPassengerId));
}

export const paymentListHandler = createReadHandler(
  z.object({ eventPassengerId: readIdSchema }),
  ({ eventPassengerId }) => fetchPayments(eventPassengerId),
);
