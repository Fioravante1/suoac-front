import { describe, expect, it } from "vitest";

import { LUCIA, buildBoarding, buildDay, buildPassenger, toBusOccupancy } from "../../boarding-testing";

import { syncDayWithBoarding } from "./boarding-day";

const day = buildDay([buildBoarding(3, [LUCIA]), buildBoarding(7, [])].map(toBusOccupancy));

describe("syncDayWithBoarding", () => {
  it("conta o ônibus aberto pela lista e não mexe nos outros", () => {
    const { buses } = syncDayWithBoarding(day, buildBoarding(3, [LUCIA, buildPassenger(2)]));

    expect(buses[0].occupiedSeats).toEqual([14, 2]);
    expect(buses[1]).toBe(day.buses[1]);
  });

  it("sem a lista, fica com a ocupação do evento", () => {
    expect(syncDayWithBoarding(day, undefined)).toBe(day);
  });
});
