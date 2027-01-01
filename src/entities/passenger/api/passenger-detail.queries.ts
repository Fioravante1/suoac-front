"use server";

// Tela v1: sai no corte do redesign (SUC-114). Leitura nova não usa Server Action.
import { endpoints, httpClient } from "@/shared/api/http-client";

import type { Passenger } from "../model";

export async function fetchPassenger(id: string): Promise<Passenger> {
  return httpClient<Passenger>(endpoints.passengers.detail(id));
}
