import { describe, expect, it } from "vitest";

import { formatElapsedTime, formatInstantDate, formatInstantTime } from "./instant-formatters";

// 15:00 em São Paulo (UTC-3). Sempre instantes com `Z`: o resultado não pode depender do fuso da máquina.
const now = new Date("2026-11-30T18:00:00.000Z");

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function before(ms: number): string {
  return new Date(now.getTime() - ms).toISOString();
}

describe("formatElapsedTime", () => {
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
    expect(formatElapsedTime(before(elapsed), now)).toBe(expected);
  });

  it("não aponta o futuro quando o relógio do aparelho está atrasado", () => {
    expect(formatElapsedTime(new Date(now.getTime() + HOUR).toISOString(), now)).toBe("agora");
  });
});

describe("formatInstantTime", () => {
  it("escreve hora e minuto com dois dígitos, no fuso do Brasil", () => {
    expect(formatInstantTime("2026-11-30T12:05:00.000Z")).toBe("09:05");
  });
});

describe("formatInstantDate", () => {
  it("lê o instante no fuso do Brasil, não em UTC", () => {
    // 01:30 UTC de 16/08 ainda é noite de 15/08 em São Paulo.
    expect(formatInstantDate("2026-08-16T01:30:00.000Z")).toBe("15/08/2026");
  });
});
