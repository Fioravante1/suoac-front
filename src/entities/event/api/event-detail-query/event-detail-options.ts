import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { Event } from "../../model";

export function eventDetailOptions(id: string) {
  return {
    queryKey: queryKeys.events.detail(id),
    queryFn: () => fetchRead<Event>(readPaths.events.detail(id)),
    enabled: Boolean(id),
  } as const;
}
