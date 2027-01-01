import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { BusBoarding } from "../../model";

import { mapBusBoarding, type BusPassengersDto } from "./bus-passengers.dto";

/** Quem viaja no ônibus, poltrona a poltrona. Só os papéis do circuito leem. */
export async function fetchBusPassengers(busId: string): Promise<BusBoarding> {
  const dto = await httpClient<BusPassengersDto>(endpoints.buses.passengers(busId));

  return mapBusBoarding(dto);
}

export const busPassengersHandler = createReadHandler(z.object({ busId: readIdSchema }), ({ busId }) =>
  fetchBusPassengers(busId),
);
