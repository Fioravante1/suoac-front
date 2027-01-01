"use server";

// Tela v1: sai no corte do redesign (SUC-114). Leitura nova não usa Server Action.
import { endpoints, httpClient } from "@/shared/api/http-client";

import type { EventPassengersFinancialResponse, PaymentStatus } from "../model";

/**
 * Variante financeira da listagem de passageiros: aceita filtro por `paymentStatus` e o response traz
 * `financialSummary` (totais sem filtro). Tem função/tipo próprios para não colidir com a listagem de
 * inscrições no cache. Ver docs/plans/PLANO_PAGINA_FINANCEIRA.md §4.2/§5.2.
 */
export async function fetchEventPassengersFinancial(
  eventId: string,
  page: number = 1,
  paymentStatus?: PaymentStatus,
  limit: number = 10,
): Promise<EventPassengersFinancialResponse> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (paymentStatus) params.set("paymentStatus", paymentStatus);

  const url = `${endpoints.eventPassengers.list(eventId)}?${params.toString()}`;

  return httpClient<EventPassengersFinancialResponse>(url);
}
