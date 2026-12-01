import { describe, expect, it } from "vitest";

import { describeWrongCurrentPassword, formatChangedAt, formatCountdown } from "./password-change-format";

// 15:00 em Sao Paulo (UTC-3). Sempre instantes com `Z`: o resultado nao pode depender do fuso da maquina.
const now = new Date("2026-11-30T18:00:00.000Z");

describe("formatChangedAt", () => {
  it("diz Hoje quando a troca foi no mesmo dia", () => {
    expect(formatChangedAt("2026-11-30T17:30:00.000Z", now)).toBe("Hoje, 14:30");
  });

  it("conta o dia no fuso do Brasil: 22h em São Paulo ainda é hoje, embora seja amanhã em UTC", () => {
    const lateNow = new Date("2026-12-01T01:30:00.000Z");

    expect(formatChangedAt("2026-12-01T00:10:00.000Z", lateNow)).toBe("Hoje, 21:10");
  });

  it("escreve a data completa quando foi em outro dia", () => {
    expect(formatChangedAt("2026-08-15T17:30:00.000Z", now)).toBe("15/08/2026, 14:30");
  });
});

describe("formatCountdown", () => {
  it.each([
    [60, "1:00"],
    [59, "0:59"],
    [5, "0:05"],
    [0, "0:00"],
    [-3, "0:00"],
  ])("%i segundos viram %s", (seconds, expected) => {
    expect(formatCountdown(seconds)).toBe(expected);
  });
});

describe("describeWrongCurrentPassword", () => {
  it("conta as tentativas restantes, no singular e no plural", () => {
    expect(describeWrongCurrentPassword(4)).toBe("Senha atual incorreta · 4 tentativas restantes");
    expect(describeWrongCurrentPassword(1)).toBe("Senha atual incorreta · 1 tentativa restante");
  });

  it("só recusa quando a API não informou a contagem", () => {
    expect(describeWrongCurrentPassword(undefined)).toBe("Senha atual incorreta.");
  });
});
