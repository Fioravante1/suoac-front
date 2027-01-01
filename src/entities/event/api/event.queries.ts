"use server";

// Tela v1: sai no corte do redesign (SUC-114). Leitura nova não usa Server Action.
import { endpoints, httpClient } from "@/shared/api/http-client";
import type { PaginatedResponse } from "@/shared/api/http-client";

import type { Event } from "../model";

export async function fetchEvents(
  circuitId: string,
  page: number = 1,
  limit: number = 10,
): Promise<PaginatedResponse<Event>> {
  const url = `${endpoints.events.list(circuitId)}?page=${page}&limit=${limit}`;

  return httpClient<PaginatedResponse<Event>>(url);
}
