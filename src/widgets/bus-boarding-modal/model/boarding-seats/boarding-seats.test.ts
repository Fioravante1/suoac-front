import { describe, expect, it } from "vitest";

import { LUCIA, buildBoarding, buildPassenger } from "../../boarding-testing";
import type { SeatSwap } from "../boarding-state";

import { SEAT_KINDS, buildBoardingSeats } from "./boarding-seats";

const boarding = buildBoarding(3, [LUCIA, buildPassenger(2, { name: "Ana" })]);
const origin = { busId: "bus-3", busNumber: 3, seatNumber: 14 };
const swap: SeatSwap = { passenger: LUCIA, origin, target: null, lostSeat: null };

function getSeat(number: number, selectedId: string | null = null, seatSwap: SeatSwap | null = null) {
  return buildBoardingSeats(boarding, selectedId, seatSwap).find((seat) => seat.number === number);
}

describe("buildBoardingSeats", () => {
  it("na consulta mostra o nome e o status, e só abre quem está sentado", () => {
    expect(getSeat(14, LUCIA.eventPassengerId)).toMatchObject({
      kind: SEAT_KINDS.PASSENGER,
      label: "Lúcia F.",
      accessibleName: "Poltrona 14, Lúcia F., Parcial",
      description: "Poltrona 14, Lúcia Ferreira, Parcial",
      isSelectable: true,
      isSelected: true,
    });
    expect(getSeat(6)).toMatchObject({ kind: SEAT_KINDS.FREE, description: "Poltrona 6, livre", isSelectable: false });
  });

  it("na troca só as livres podem ser escolhidas", () => {
    expect(getSeat(6, null, swap)).toMatchObject({ kind: SEAT_KINDS.AVAILABLE, isSelectable: true });
    expect(getSeat(2, null, swap)).toMatchObject({ kind: SEAT_KINDS.BLOCKED, isSelectable: false });
    expect(getSeat(14, null, swap)).toMatchObject({ kind: SEAT_KINDS.CURRENT, isSelectable: false });
  });

  it("marca a poltrona nova e a que outra pessoa ocupou", () => {
    const place = { ...origin, seatNumber: 19 };

    expect(getSeat(19, null, { ...swap, target: place })).toMatchObject({ kind: SEAT_KINDS.TARGET, isSelected: true });
    expect(getSeat(19, null, { ...swap, lostSeat: place })).toMatchObject({ kind: SEAT_KINDS.LOST, label: "Ocupada" });
  });

  it("não marca a poltrona atual em outro ônibus", () => {
    const elsewhere = { ...swap, origin: { ...origin, busId: "bus-7", busNumber: 7 } };

    expect(getSeat(14, null, elsewhere)?.kind).toBe(SEAT_KINDS.BLOCKED);
  });
});
