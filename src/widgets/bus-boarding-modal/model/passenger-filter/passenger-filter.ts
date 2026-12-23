import type { BusPassenger } from "@/entities/bus";

import { isPaymentOpen } from "../payment-tone";

export const PASSENGER_FILTERS = { ALL: "all", OPEN_PAYMENT: "open-payment" } as const;

export type PassengerFilter = (typeof PASSENGER_FILTERS)[keyof typeof PASSENGER_FILTERS];

export const PASSENGER_FILTER_LABELS: Record<PassengerFilter, string> = {
  [PASSENGER_FILTERS.ALL]: "Todos",
  [PASSENGER_FILTERS.OPEN_PAYMENT]: "Pagamento em aberto",
};

function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function countOpenPayments(passengers: readonly BusPassenger[]): number {
  return passengers.filter((passenger) => isPaymentOpen(passenger.paymentStatus)).length;
}

/** Filtra por nome ou congregação, sem diferença de acento ou caixa, e por quem ainda deve. */
export function filterPassengers(
  passengers: readonly BusPassenger[],
  query: string,
  filter: PassengerFilter,
): BusPassenger[] {
  const term = normalizeSearch(query.trim());

  return passengers
    .filter((passenger) => filter === PASSENGER_FILTERS.ALL || isPaymentOpen(passenger.paymentStatus))
    .filter((passenger) => normalizeSearch(`${passenger.name} ${passenger.congregationName}`).includes(term));
}
