import type { ApiSchemas, DtoFor } from "@/shared/api";

import type { MovedSeat } from "../model";

export type MovedSeatDto = DtoFor<MovedSeat, ApiSchemas["MoveSeatResponse"]>;
