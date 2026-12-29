import { describe, expect, it } from "vitest";

import { buildBusSeats } from "@/entities/bus";

import { findNextSeat, getSeatStep } from "./seat-navigation";

const seats = buildBusSeats(46, []);

function move(from: number, key: string, isHorizontal: boolean, among = seats): number | undefined {
  const current = seats.find((seat) => seat.number === from);
  const step = getSeatStep(key, isHorizontal);

  return current && step ? findNextSeat(among, current, step)?.number : undefined;
}

describe("setas na planta", () => {
  it("em pé, cruza o corredor para o lado e muda de fileira para baixo", () => {
    expect(move(2, "ArrowRight", false)).toBe(4);
    expect(move(2, "ArrowDown", false)).toBe(6);
    expect(move(1, "ArrowUp", false)).toBeUndefined();
  });

  it("deitada, a fileira seguinte fica à direita, e o lado direito do ônibus, em cima", () => {
    expect(move(1, "ArrowRight", true)).toBe(5);
    expect(move(1, "ArrowUp", true)).toBe(2);
    expect(move(4, "ArrowDown", true)).toBe(2);
    expect(move(27, "ArrowRight", true)).toBe(31);
  });

  it("vai à mais próxima quando não há outra na mesma linha", () => {
    const among = seats.filter(({ number }) => number === 1 || number === 8);

    expect(move(1, "ArrowDown", false, among)).toBe(8);
  });

  it("ignora as outras teclas", () => expect(getSeatStep("Enter", false)).toBeNull());
});
