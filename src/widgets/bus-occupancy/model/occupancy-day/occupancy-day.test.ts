import { describe, expect, it } from "vitest";

import { OCCUPANCY_DAY_STATUSES } from "@/entities/bus";

import { FRIDAY, SATURDAY, SUNDAY, buildBus, buildDay } from "../../occupancy-testing";

import {
  getCancelledTitle,
  getCapacityWarning,
  getCompactDayName,
  getDayCardText,
  getDayHeadline,
  getDayName,
  getDaySegmentText,
  getDayTone,
  getFleetText,
  getOccupancyHint,
  getWaitingMessage,
  getWithoutBusesText,
} from "./occupancy-day";

const CANCELLED = { status: OCCUPANCY_DAY_STATUSES.CANCELLED };
const CANCELLED_FRIDAY = buildDay({ ...CANCELLED, withoutSeat: 30, buses: [buildBus(1, 0)] });

function dayWith(occupied: number) {
  return buildDay({ buses: [buildBus(1, occupied, 100)] });
}

describe("nome do dia", () => {
  it("começa com maiúscula e encurta quando pedido", () => {
    expect(getDayName(FRIDAY)).toBe("Sexta-feira");
    expect(getCompactDayName(FRIDAY)).toBe("Sexta");
    expect(getCompactDayName(SATURDAY)).toBe("Sábado");
  });
});

describe("tom do dia", () => {
  it("segue o percentual, e gente sem poltrona é sempre crítico", () => {
    expect(getDayTone(dayWith(79))).toBe("normal");
    expect(getDayTone(dayWith(80))).toBe("warning");
    expect(getDayTone(dayWith(95))).toBe("critical");
    expect(getDayTone(SATURDAY)).toBe("critical");
    expect(getDayTone(SUNDAY)).toBe("critical");
    expect(getDayTone(buildDay())).toBe("neutral");
    expect(getDayTone(CANCELLED_FRIDAY)).toBe("neutral");
  });
});

describe("textos do dia no seletor", () => {
  it("mostra o que o dia tem de mais grave no cartão", () => {
    expect(getDayCardText(FRIDAY)).toEqual({ value: "84%", detail: "42 livres" });
    expect(getDayCardText(dayWith(99))).toEqual({ value: "99%", detail: "1 livre" });
    expect(getDayCardText(SATURDAY)).toEqual({ value: "100%", detail: "12 sem poltrona" });
    expect(getDayCardText(SUNDAY)).toEqual({ value: "100", detail: "sem poltrona" });
    expect(getDayCardText(CANCELLED_FRIDAY)).toEqual({ value: "Cancelado", detail: "" });
  });

  it("resume o mesmo no segmentado", () => {
    expect(getDaySegmentText(FRIDAY)).toEqual({ value: "Sex", detail: "84%" });
    expect(getDaySegmentText(SATURDAY).detail).toBe("12 sem lugar");
    expect(getDaySegmentText(SUNDAY).detail).toBe("sem ônibus");
    expect(getDaySegmentText(CANCELLED_FRIDAY).detail).toBe("cancelado");
  });
});

describe("apoio do título", () => {
  it("convida a escolher o dia, ou diz qual é quando só há um", () => {
    expect(getOccupancyHint(FRIDAY, false)).toBe("Escolha um dia para ver os assentos · 6 ônibus de 46 lugares");
    expect(getOccupancyHint(FRIDAY, true)).toBe("Sexta-feira, 23/10 · 6 ônibus de 46 lugares");
    expect(getOccupancyHint(SUNDAY, true)).toBe("Domingo, 25/10");
    expect(getOccupancyHint(CANCELLED_FRIDAY, true)).toBe("Sexta-feira, 23/10");
  });

  it("omite os lugares quando os ônibus têm tamanhos diferentes", () => {
    expect(getFleetText(buildDay({ buses: [buildBus(1, 0), buildBus(2, 0, 50)] }))).toBe("2 ônibus");
    expect(getFleetText(SUNDAY)).toBe("");
  });
});

describe("resumo do dia", () => {
  it("destaca quem está sem poltrona ou, sem ninguém, os lugares livres", () => {
    expect(getDayHeadline(SATURDAY)).toEqual({ value: "12", label: "passageiros sem poltrona" });
    expect(getDayHeadline(buildDay({ withoutSeat: 1 }))).toEqual({ value: "1", label: "passageiro sem poltrona" });
    expect(getDayHeadline(FRIDAY)).toEqual({ value: "42", label: "lugares livres" });
    expect(getDayHeadline(dayWith(99))).toEqual({ value: "1", label: "lugar livre" });
  });

  it("avisa a partir de 80% e de 95%, e cede a vez ao aviso de gente sem poltrona", () => {
    expect(getCapacityWarning(dayWith(79))).toBeNull();
    expect(getCapacityWarning(dayWith(80))).toBe("Passou do alerta de 80% da capacidade");
    expect(getCapacityWarning(dayWith(95))).toBe("Acima de 95% da capacidade");
    expect(getCapacityWarning(SATURDAY)).toBeNull();
  });

  it("diz quantos ônibus a mais resolvem", () => {
    expect(getWaitingMessage(SATURDAY)).toBe("Os 2 ônibus estão lotados. Com mais 1, todos recebem poltrona.");
    expect(getWaitingMessage(buildDay({ withoutSeat: 47, buses: [buildBus(1, 46)] }))).toBe(
      "O único ônibus está lotado. Com mais 2, todos recebem poltrona.",
    );
  });
});

describe("aviso com lugar livre e gente esperando", () => {
  it("não diz que os ônibus estão lotados e desconta os lugares livres", () => {
    expect(getWaitingMessage(buildDay({ withoutSeat: 10, buses: [buildBus(1, 6)] }))).toBe(
      "Ainda há 40 lugares livres nos ônibus deste dia.",
    );
    expect(getWaitingMessage(buildDay({ withoutSeat: 48, buses: [buildBus(1, 45)] }))).toBe(
      "Ainda há 1 lugar livre nos ônibus deste dia. Com mais 2 ônibus, todos recebem poltrona.",
    );
  });
});

describe("dia sem ônibus", () => {
  it("concorda com o dia e calcula o mínimo de ônibus", () => {
    const text = getWithoutBusesText(SUNDAY);

    expect(text.title).toBe("Nenhum ônibus no domingo");
    expect(text.description).toMatch(/^100 passageiros já inscritos neste dia\./);
    expect(text.need).toBe("Para 100 passageiros, são pelo menos 3 ônibus de 46 lugares.");
  });

  it("usa o singular", () => {
    const text = getWithoutBusesText(buildDay({ withoutSeat: 1 }));

    expect(text.title).toBe("Nenhum ônibus na sexta-feira");
    expect(text.description).toMatch(/^1 passageiro já inscrito neste dia\./);
    expect(text.need).toBe("Para 1 passageiro, é pelo menos 1 ônibus de 46 lugares.");
  });

  it("não calcula ônibus sem ninguém inscrito", () => {
    expect(getWithoutBusesText(buildDay()).need).toBeNull();
  });
});

describe("getCancelledTitle", () => {
  it("concorda com o gênero do dia", () => {
    expect(getCancelledTitle(CANCELLED_FRIDAY)).toBe("Sexta-feira, 23/10, foi cancelada");
    expect(getCancelledTitle({ ...SATURDAY, ...CANCELLED })).toBe("Sábado, 24/10, foi cancelado");
  });
});
