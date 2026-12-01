import { describe, expect, it } from "vitest";

import {
  describeWrongCurrentPassword,
  formatChangedAt,
  formatClockTime,
  formatCountdown,
  formatInstantDate,
  formatLastAccess,
} from "./password-change-format";

// 15:00 em Sao Paulo (UTC-3).
const now = new Date("2026-11-30T18:00:00.000Z");

function before(ms: number): string {
  return new Date(now.getTime() - ms).toISOString();
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatLastAccess", () => {
  it.each([
    [10_000, "agora"],
    [5 * MINUTE, "há 5 minutos"],
    [3 * HOUR, "há 3 horas"],
    [DAY, "ontem"],
    [2 * DAY, "anteontem"],
    [10 * DAY, "há 10 dias"],
    [65 * DAY, "há 2 meses"],
    [800 * DAY, "há 2 anos"],
  ])("escolhe a unidade para %i ms atrás", (elapsed, expected) => {
    expect(formatLastAccess(before(elapsed), now)).toBe(expected);
  });

  it("não aponta o futuro quando o relógio do aparelho está atrasado", () => {
    expect(formatLastAccess(new Date(now.getTime() + HOUR).toISOString(), now)).toBe("agora");
  });
});

describe("formatClockTime", () => {
  it("escreve hora e minuto com dois dígitos", () => {
    expect(formatClockTime("2026-11-30T12:05:00.000Z")).toBe("09:05");
  });
});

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

describe("formatInstantDate", () => {
  it("lê o instante no fuso do Brasil, não em UTC", () => {
    // 01:30 UTC de 16/08 ainda e noite de 15/08 em Sao Paulo.
    expect(formatInstantDate("2026-08-16T01:30:00.000Z")).toBe("15/08/2026");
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
