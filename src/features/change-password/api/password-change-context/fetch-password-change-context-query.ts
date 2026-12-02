"use server";

import { endpoints, httpClient } from "@/shared/api/http-client";

import type { PasswordChangeContext } from "./password-change-context.dto";

export async function fetchPasswordChangeContext(): Promise<PasswordChangeContext> {
  return httpClient<PasswordChangeContext>(endpoints.auth.passwordChangeContext);
}
