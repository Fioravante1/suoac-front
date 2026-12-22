"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { UserProfile } from "../../model/user";

/** Busca o perfil do usuário autenticado (`GET /users/me`), incluindo o próprio celular. */
export async function fetchMyProfile(): Promise<UserProfile> {
  return httpClient<UserProfile>(endpoints.users.me);
}
