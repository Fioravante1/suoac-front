import { expect, it } from "vitest";

import { describeDaysRemaining, describeOnWeekday } from "./day-text";

it("concorda o dia da semana", () => {
  expect(describeOnWeekday("2026-10-23T00:00:00.000Z")).toBe("na sexta-feira");
  expect(describeOnWeekday("2026-10-24T00:00:00.000Z")).toBe("no sábado");
});

it("escreve quanto falta", () => {
  expect([0, 1, 5].map(describeDaysRemaining)).toEqual(["hoje", "amanhã", "em 5 dias"]);
});
