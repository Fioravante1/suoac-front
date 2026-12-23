import { describe, expect, it } from "vitest";

import { SUNDAY, buildDay } from "../../boarding-testing";

import { getDayTitle, getOnWeekday, getRouteText, getTripText, toSeatName } from "./boarding-text";

const FRIDAY = "2026-10-23T00:00:00.000Z";
const SATURDAY = "2026-10-24T00:00:00.000Z";

describe("textos do embarque", () => {
  it("escreve o dia e concorda com ele", () => {
    expect(getDayTitle(FRIDAY)).toBe("Sexta-feira, 23/10");
    expect(getOnWeekday(FRIDAY)).toBe("na sexta-feira");
    expect(getOnWeekday(SATURDAY)).toBe("no sábado");
  });

  it.each([
    ["Lúcia Ferreira", "Lúcia F."],
    ["Ana Paula de Souza", "Ana S."],
    ["Ana", "Ana"],
  ])("encurta %s para %s", (name, expected) => expect(toSeatName(name)).toBe(expected));

  it("lista os dias da viagem na ordem do evento", () => {
    const days = [buildDay([]), SUNDAY];

    expect(getTripText(["sunday", "friday"], days)).toBe("Sex · Dom");
    expect(getTripText(["friday"], [])).toBe("");
  });

  it("diz se a pessoa muda de ônibus e que a troca vale só no dia", () => {
    expect(getRouteText({ fromBusNumber: 3, toBusNumber: 3, date: FRIDAY })).toBe(
      "Continua no ônibus 3 · só na sexta-feira, 23/10",
    );
    expect(getRouteText({ fromBusNumber: 3, toBusNumber: 7, date: SATURDAY })).toBe(
      "Do ônibus 3 para o ônibus 7 · só no sábado, 24/10",
    );
  });
});
