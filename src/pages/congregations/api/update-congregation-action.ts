"use server";

import { z } from "zod";

import type { Congregation } from "@/entities/congregation";
import { actionId, actionPayload, type ActionResult } from "@/shared/api";
import { endpoints, httpClient } from "@/shared/api/http-client";
import { runAction } from "@/shared/api/run-action";

import { updateCongregationDtoSchema, type UpdateCongregationDto } from "./congregation.dto";

const updateCongregationInput = z.object({
  id: actionId("Congregação inválida."),
  dto: actionPayload(updateCongregationDtoSchema),
});

export async function updateCongregationAction(
  id: string,
  dto: UpdateCongregationDto,
): Promise<ActionResult<Congregation>> {
  return runAction({
    schema: updateCongregationInput,
    input: { id, dto },
    handler: (input) =>
      httpClient<Congregation>(endpoints.congregations.update(input.id), { method: "PATCH", body: input.dto }),
    failureMessage: "Erro ao atualizar congregação.",
  });
}
