import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler } from "@/shared/api/read-handler";

import type { PasswordChangeContext } from "./password-change-context.dto";

export async function fetchPasswordChangeContext(): Promise<PasswordChangeContext> {
  return httpClient<PasswordChangeContext>(endpoints.auth.passwordChangeContext);
}

export const passwordChangeContextHandler = createReadHandler(z.object({}), () => fetchPasswordChangeContext());
