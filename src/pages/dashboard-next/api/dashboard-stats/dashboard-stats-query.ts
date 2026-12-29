"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { DashboardStats } from "../../model";

/** O que a página usa da resposta do dashboard; o resto dela é da tela antiga. */
interface DashboardDto {
  stats: {
    totalPassengers: number;
    totalExpected: string;
    totalReceived: string;
  };
}

/** Os totais de inscritos e de pagamento do evento inteiro. */
export async function fetchDashboardStats(eventId: string): Promise<DashboardStats> {
  const { stats } = await httpClient<DashboardDto>(endpoints.events.dashboard(eventId));

  return {
    totalPassengers: stats.totalPassengers,
    totalExpected: stats.totalExpected,
    totalReceived: stats.totalReceived,
  };
}
