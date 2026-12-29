import { describe, expect, it } from "vitest";

import { OCCUPANCY_DAY_STATUSES } from "@/entities/bus";
import { EVENT_STATUSES } from "@/entities/event";

import { EVENT, WITHOUT_BUSES, buildCongregations, buildOccupancyDay } from "../../overview-testing";

import {
  getDeadlineIndicator,
  getOccupancyIndicator,
  getPassengersIndicator,
  getReceivedIndicator,
} from "./overview-indicators";

const STATS = { totalPassengers: 1240, totalExpected: "1000.00", totalReceived: "670.00" };

describe("getPassengersIndicator", () => {
  it("conta quantas congregações já inscreveram alguém", () => {
    expect(getPassengersIndicator(STATS, buildCongregations([100, 40, null]))).toMatchObject({
      value: "1.240",
      detail: "2 de 3 congregações",
    });
  });

  it("mostra o total mesmo sem a contagem de congregações", () => {
    expect(getPassengersIndicator(STATS, undefined)).toMatchObject({ value: "1.240", detail: "" });
  });
});

describe("getOccupancyIndicator", () => {
  it("soma os dias que acontecem e ignora o cancelado", () => {
    const days = [
      buildOccupancyDay("friday", [46]),
      buildOccupancyDay("saturday", [23]),
      buildOccupancyDay("sunday", [0], { status: OCCUPANCY_DAY_STATUSES.CANCELLED }),
    ];

    expect(getOccupancyIndicator({ days })).toMatchObject({ value: "75%", detail: "69 de 92 lugares nos 2 dias" });
  });

  it("usa o singular no evento de um dia", () => {
    expect(getOccupancyIndicator({ days: [buildOccupancyDay("friday", [23])] }).detail).toBe("23 de 46 lugares no dia");
  });

  it("não inventa percentual sem ônibus", () => {
    expect(getOccupancyIndicator(WITHOUT_BUSES)).toMatchObject({ value: "—", detail: "Nenhum ônibus cadastrado" });
  });
});

describe("getReceivedIndicator", () => {
  it.each([
    ["0.00", "0%"],
    ["1.00", "1%"],
    ["670.00", "67%"],
    ["999.00", "99%"],
    ["1000.00", "100%"],
  ])("com R$ %s de R$ 1.000 recebidos, mostra %s", (totalReceived, percentage) => {
    const { detail } = getReceivedIndicator({ ...STATS, totalReceived });

    expect(detail.startsWith(`${percentage} de `)).toBe(true);
  });

  it("não divide por zero sem valor a receber", () => {
    const indicator = getReceivedIndicator({ ...STATS, totalExpected: "0.00", totalReceived: "0.00" });

    expect(indicator.detail).toBe("Nada a receber ainda");
  });
});

describe("getDeadlineIndicator", () => {
  it.each([
    ["2026-10-01", "11 dias", "default"],
    ["2026-10-05", "7 dias", "attention"],
    ["2026-10-11", "1 dia", "attention"],
    ["2026-10-12", "Hoje", "attention"],
  ])("em %s, faltam %s", (today, value, tone) => {
    expect(getDeadlineIndicator(EVENT, today)).toEqual({
      label: "Inscrições encerram",
      value,
      detail: "Segunda, 12/10",
      tone,
    });
  });

  it("já conta como encerrado no dia seguinte ao prazo, mesmo com o evento aberto", () => {
    expect(getDeadlineIndicator(EVENT, "2026-10-13")).toMatchObject({ label: "Inscrições", value: "Encerradas" });
  });

  it("mostra o dia do encerramento antecipado", () => {
    const event = { ...EVENT, status: EVENT_STATUSES.CLOSED, registrationClosedAt: "2026-10-09T15:00:00.000Z" };

    expect(getDeadlineIndicator(event, "2026-10-10")).toMatchObject({ value: "Encerradas", detail: "Sexta, 09/10" });
  });
});
