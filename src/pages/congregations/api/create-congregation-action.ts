"use server";

import { z } from "zod";

import type { Congregation } from "@/entities/congregation";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { createCongregationDtoSchema, type CreateCongregationDto } from "./congregation.dto";

const createCongregationInput = z.object({
  circuitId: actionId("Circuito inválido."),
  dto: actionPayload(createCongregationDtoSchema),
});

export async function createCongregationAction(
  circuitId: string,
  dto: CreateCongregationDto,
): Promise<ActionResult<Congregation>> {
  return runAction({
    schema: createCongregationInput,
    input: { circuitId, dto },
    handler: (input) =>
      httpClient<Congregation>(endpoints.congregations.create(input.circuitId), { method: "POST", body: input.dto }),
    failureMessage: "Erro ao criar congregação.",
  });
}
