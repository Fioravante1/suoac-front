"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { CongregationTeam } from "../../model";

export async function fetchCongregationTeam(congregationId: string): Promise<CongregationTeam> {
  return httpClient<CongregationTeam>(endpoints.congregationTeam.detail(congregationId));
}
