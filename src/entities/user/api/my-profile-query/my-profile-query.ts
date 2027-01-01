import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler } from "@/shared/api/read-handler";

import type { UserProfile } from "../../model/user";

/** Busca o perfil do usuário autenticado (`GET /users/me`), incluindo o próprio celular. */
export async function fetchMyProfile(): Promise<UserProfile> {
  return httpClient<UserProfile>(endpoints.users.me);
}

export const myProfileHandler = createReadHandler(z.object({}), () => fetchMyProfile());
