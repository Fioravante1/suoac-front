import type { ApiSchemas, DtoFor } from "@/shared/api";

import type { EventDay } from "../model";

export type EventDayDto = DtoFor<EventDay, ApiSchemas["EventDayResponse"]>;
