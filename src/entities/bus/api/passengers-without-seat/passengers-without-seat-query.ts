"use server";

import { endpoints, httpClient, type PaginatedResponse } from "@/shared/api/http-client";

import type { PassengerWithoutSeat } from "../../model";

import { mapPassengerWithoutSeat, type PassengerWithoutSeatDto } from "./passengers-without-seat.dto";

const PAGE_LIMIT = 20;

/** Quem está sem poltrona no dia, da inscrição mais antiga para a mais nova. */
export async function fetchPassengersWithoutSeat(
  eventId: string,
  eventDayId: string,
  page: number,
): Promise<PaginatedResponse<PassengerWithoutSeat>> {
  const url = `${endpoints.buses.passengersWithoutSeat(eventId, eventDayId)}?page=${page}&limit=${PAGE_LIMIT}`;
  const response = await httpClient<PaginatedResponse<PassengerWithoutSeatDto>>(url);

  return { data: response.data.map(mapPassengerWithoutSeat), meta: response.meta };
}
