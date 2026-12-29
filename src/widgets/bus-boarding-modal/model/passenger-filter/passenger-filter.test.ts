import { describe, expect, it } from "vitest";

import { LUCIA, buildPassenger } from "../../boarding-testing";

import { PASSENGER_FILTERS, countOpenPayments, filterPassengers } from "./passenger-filter";

const passengers = [
  LUCIA,
  buildPassenger(1, { paymentStatus: "PENDING" }),
  buildPassenger(2),
  buildPassenger(3, { paymentStatus: "EXEMPT" }),
];

function seatsOf(query: string, filter: Parameters<typeof filterPassengers>[2] = PASSENGER_FILTERS.ALL) {
  return filterPassengers(passengers, query, filter).map(({ seatNumber }) => seatNumber);
}

describe("filterPassengers", () => {
  it("busca por nome ou congregação, sem diferença de acento e caixa", () => {
    expect(seatsOf(" LUCIA ")).toEqual([14]);
    expect(seatsOf("paulista")).toEqual([14]);
    expect(seatsOf("")).toEqual([14, 1, 2, 3]);
    expect(seatsOf("ninguém")).toEqual([]);
  });

  it("conta e filtra como em aberto só o pendente e o parcial", () => {
    expect(seatsOf("", PASSENGER_FILTERS.OPEN_PAYMENT)).toEqual([14, 1]);
    expect(countOpenPayments(passengers)).toBe(2);
  });
});
