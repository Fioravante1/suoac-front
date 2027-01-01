import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { Event } from "../../model";

export async function fetchEvent(id: string): Promise<Event> {
  return httpClient<Event>(endpoints.events.detail(id));
}

export const eventHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchEvent(eventId),
);
