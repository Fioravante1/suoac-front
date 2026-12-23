"use server";

import type { ActionResult } from "@/shared/api";
import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";

import { ADD_BUSES_ERRORS, type AddBusesPayload } from "../../model";

/** O que a tela usa do ônibus criado; a ocupação recarregada traz o resto. */
interface CreatedBusDto {
  id: string;
}

/** Cadastra os ônibus nos dias escolhidos e devolve quantos foram criados. */
export async function addBusesAction(eventId: string, payload: AddBusesPayload): Promise<ActionResult<number>> {
  if (!eventId) return { success: false, error: "Evento inválido." };

  try {
    const buses = await httpClient<CreatedBusDto[]>(endpoints.buses.create(eventId), {
      method: "POST",
      body: { ...payload },
    });

    return { success: true, data: buses.length };
  } catch (error) {
    // Só a recusa da API garante que nada foi gravado. Sem resposta ou com 5xx, não dá para saber.
    const isRefusal = error instanceof HttpError && error.status < 500;

    return { success: false, error: isRefusal ? error.message : ADD_BUSES_ERRORS.UNCONFIRMED };
  }
}
