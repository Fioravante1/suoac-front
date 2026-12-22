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

  it("marca os quatro itens verificáveis como prontos e deixa apenas ônibus em breve", () => {
    const preview = buildEventFormPreview(buildValues(), 24);

    expect(preview.readyCount).toBe(4);
    expect(preview.totalCount).toBe(4);
    expect(preview.audienceLabel).toBe("Visível para todas as 24 congregações");
    expect(preview.checks.filter((check) => check.isComingSoon).map((check) => check.id)).toEqual(["buses"]);
    expect(preview.checks.find((check) => check.id === "congregations")).toMatchObject({
      isDone: true,
      isComingSoon: false,
      detail: "Todas, inclusive as criadas depois",
    });
  });

  it("deixa pendente o que ainda não foi preenchido e desmarca congregações quando nenhuma está selecionada", () => {
    const empty = buildEventFormPreview(buildCreateDefaultValues(), 24);

    expect(empty.readyCount).toBe(1);
    expect(empty.totalCount).toBe(4);
    expect(empty.dayTiles).toEqual([]);
    expect(empty.pricePerPerson).toBeNull();

    const noneSelected = buildEventFormPreview(buildValues({ allCongregations: false, congregationIds: [] }), 24);

    expect(noneSelected.readyCount).toBe(3);
    expect(noneSelected.audienceLabel).toBe("Nenhuma congregação vai ver o evento");
    expect(noneSelected.checks.find((check) => check.id === "congregations")).toMatchObject({
      isDone: false,
      detail: "Marque pelo menos uma",
    });

    const partial = buildEventFormPreview(
      buildValues({ allCongregations: false, congregationIds: ["c-1", "c-2"] }),
      24,
    );

    expect(partial.audienceLabel).toBe("Visível para 2 de 24 congregações");
    expect(partial.checks.find((check) => check.id === "congregations")).toMatchObject({
      isDone: true,
      detail: "2 de 24",
    });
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
