import { describe, expect, it } from "vitest";

import { EVENT_DAY_STATUSES } from "@/entities/event";

import { buildCreateDefaultValues, buildEmptyDay, type EventFormValues } from "../event-form-schema";

import { buildEventFormPreview } from "./event-form-preview";

function buildValues(overrides: Partial<EventFormValues> = {}): EventFormValues {
  return {
    ...buildCreateDefaultValues(),
    title: " Assembleia de Circuito ",
    venue: "Salão de Assembleias",
    ticketPrice: "40",
    registrationDeadline: "2026-10-12",
    paymentDeadline: "2026-10-19",
    days: [buildEmptyDay({ date: "2026-10-24" }), buildEmptyDay({ date: "2026-10-23" })],
    ...overrides,
  };
}

describe("buildEventFormPreview", () => {
  it("mostra nome e local aparados, os dias em ordem e o valor por pessoa", () => {
    const preview = buildEventFormPreview(buildValues());

    expect(preview.title).toBe("Assembleia de Circuito");
    expect(preview.dayTiles.map((tile) => [tile.weekday, tile.day])).toEqual([
      ["Sex", "23"],
      ["Sáb", "24"],
    ]);
    expect(preview.dayCount).toBe(2);
    expect(preview.pricePerPerson?.replace(/\s/g, " ")).toBe("R$ 80,00");
  });

  it("marca os três itens verificáveis como prontos e deixa os outros dois em breve, fora da conta", () => {
    const preview = buildEventFormPreview(buildValues());

    expect(preview.readyCount).toBe(3);
    expect(preview.totalCount).toBe(3);
    expect(preview.checks.filter((check) => check.isComingSoon).map((check) => check.id)).toEqual([
      "buses",
      "congregations",
    ]);
  });

  it("deixa pendente o que ainda não foi preenchido", () => {
    const preview = buildEventFormPreview(buildCreateDefaultValues());

    expect(preview.readyCount).toBe(0);
    expect(preview.dayTiles).toEqual([]);
    expect(preview.pricePerPerson).toBeNull();
  });

  it("não conta dia cancelado na prévia nem no valor", () => {
    const days = [
      buildEmptyDay({ date: "2026-10-23" }),
      buildEmptyDay({ date: "2026-10-24", status: EVENT_DAY_STATUSES.CANCELLED }),
    ];
    const preview = buildEventFormPreview(buildValues({ days }));

    expect(preview.dayCount).toBe(1);
    expect(preview.pricePerPerson?.replace(/\s/g, " ")).toBe("R$ 40,00");
  });

  it("deixa as datas pendentes com um dia sem data", () => {
    const preview = buildEventFormPreview(
      buildValues({ days: [buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay()] }),
    );

    expect(preview.checks.find((check) => check.id === "dates")?.isDone).toBe(false);
  });
});
