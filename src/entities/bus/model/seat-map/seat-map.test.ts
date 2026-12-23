import { describe, expect, it } from "vitest";

import { buildBusSeats } from "./seat-map";

describe("buildBusSeats", () => {
  it("distribui 46 poltronas em 12 fileiras, sem ocupar o corredor nem a porta", () => {
    const seats = buildBusSeats(46, []);

    expect(seats).toHaveLength(46);
    expect(seats.map(({ number }) => number)).toEqual(Array.from({ length: 46 }, (_, index) => index + 1));
    expect(Math.max(...seats.map(({ row }) => row))).toBe(11);
    expect(seats.some(({ column }) => column === 2)).toBe(false);
    expect(seats.filter(({ row }) => row === 7).map(({ column }) => column)).toEqual([0, 1]);
  });

  it("marca só as poltronas ocupadas", () => {
    const occupied = buildBusSeats(46, [1, 30]).filter(({ isOccupied }) => isOccupied);

    expect(occupied.map(({ number }) => number)).toEqual([1, 30]);
  });

  it.each([1, 20, 28, 29, 50])("entrega exatamente %i poltronas", (capacity) => {
    expect(buildBusSeats(capacity, [])).toHaveLength(capacity);
  });
});
