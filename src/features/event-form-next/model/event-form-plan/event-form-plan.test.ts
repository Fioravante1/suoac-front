import { describe, expect, it, vi } from "vitest";

import { EVENT_STATUSES, EVENT_TYPES } from "@/entities/event";

import type { EventFormAccess } from "../event-form-rules";
import { buildEmptyDay, type EventFormValues } from "../event-form-schema";

import { applyCompletedSteps, planEventSave, runSaveSteps, type SaveStep } from "./event-form-plan";

const baseline: EventFormValues = {
  type: EVENT_TYPES.REGIONAL_CONVENTION,
  title: "Congresso 2026",
  venue: "Salão",
  ticketPrice: "40.00",
  registrationDeadline: "2026-10-12",
  paymentDeadline: "2026-10-19",
  observations: "",
  allCongregations: true,
  congregationIds: [],
  days: [buildEmptyDay({ id: "day-1", date: "2026-10-23" }), buildEmptyDay({ id: "day-2", date: "2026-10-24" })],
};

function access(status: keyof typeof EVENT_STATUSES, isCoordinator = true): EventFormAccess {
  return { mode: "edit", status, isCoordinator };
}

describe("planEventSave", () => {
  it("não planeja nada quando nada mudou, mesmo com o preço escrito de outro jeito", () => {
    const values = { ...baseline, ticketPrice: "40" };

    expect(planEventSave(values, baseline, access("OPEN"))).toEqual([]);
  });

  it("manda só os campos que mudaram, nesta ordem: evento, remoções que deixam dia salvo, dias novos, horários", () => {
    const values: EventFormValues = {
      ...baseline,
      title: "Congresso 2026 (Campinas)",
      days: [{ ...baseline.days[0], departureTime: "06:30" }, buildEmptyDay({ date: "2026-10-25" })],
    };

    expect(planEventSave(values, baseline, access("DRAFT"))).toEqual([
      { kind: "update-event", fields: { title: "Congresso 2026 (Campinas)" } },
      { kind: "remove-day", dayId: "day-2" },
      { kind: "add-day", rowIndex: 1, day: { date: "2026-10-25", departureTime: "06:00", returnTime: "18:00" } },
      { kind: "update-day", dayId: "day-1", times: { departureTime: "06:30" } },
    ]);
  });

  it("não manda os prazos do evento aberto quando o assistente os mexeu sem poder", () => {
    const values = { ...baseline, registrationDeadline: "2026-10-10", title: "Novo nome" };

    expect(planEventSave(values, baseline, access("OPEN", false))).toEqual([
      { kind: "update-event", fields: { title: "Novo nome" } },
    ]);
    expect(planEventSave(values, baseline, access("OPEN", true))).toEqual([
      { kind: "update-event", fields: { registrationDeadline: "2026-10-10", title: "Novo nome" } },
    ]);
  });

  it("só manda as observações quando as inscrições estão encerradas", () => {
    const values = { ...baseline, title: "Outro", observations: "Levar água" };

    expect(planEventSave(values, baseline, access("CLOSED"))).toEqual([
      { kind: "update-event", fields: { observations: "Levar água" } },
    ]);
  });

  it("troca o único dia salvo de um rascunho por um novo: adiciona o novo e depois remove o antigo", () => {
    const single: EventFormValues = { ...baseline, days: [baseline.days[0]] };
    const values: EventFormValues = { ...single, days: [buildEmptyDay({ date: "2026-10-25" })] };

    expect(planEventSave(values, single, access("DRAFT"))).toEqual([
      { kind: "add-day", rowIndex: 0, day: { date: "2026-10-25", departureTime: "06:00", returnTime: "18:00" } },
      { kind: "remove-day", dayId: "day-1" },
    ]);
  });

  it("com 14 dias salvos, trocar um remove antes de adicionar, para não chegar a 15", () => {
    const full: EventFormValues = {
      ...baseline,
      days: Array.from({ length: 14 }, (_, index) =>
        buildEmptyDay({ id: `day-${index}`, date: `2026-10-${10 + index}` }),
      ),
    };
    const values: EventFormValues = {
      ...full,
      days: [...full.days.slice(1), buildEmptyDay({ date: "2026-10-30" })],
    };

    expect(planEventSave(values, full, access("DRAFT"))).toEqual([
      { kind: "remove-day", dayId: "day-0" },
      { kind: "add-day", rowIndex: 13, day: { date: "2026-10-30", departureTime: "06:00", returnTime: "18:00" } },
    ]);
  });

  it("trocando todos os dias salvos, deixa para depois das adições só a remoção do último", () => {
    const values: EventFormValues = { ...baseline, days: [buildEmptyDay({ date: "2026-10-30" })] };

    expect(planEventSave(values, baseline, access("DRAFT")).map((step) => step.kind)).toEqual([
      "remove-day",
      "add-day",
      "remove-day",
    ]);
  });

  it("nunca planeja tirar todos os dias salvos sem sobrar nenhum", () => {
    const values: EventFormValues = { ...baseline, days: [] };

    expect(planEventSave(values, baseline, access("DRAFT")).filter((step) => step.kind === "remove-day")).toEqual([]);
  });

  it("não remove dia salvo em evento aberto", () => {
    const values = { ...baseline, days: [baseline.days[0]] };

    expect(planEventSave(values, baseline, access("OPEN"))).toEqual([]);
  });

  it("planeja mudança de congregações em evento aberto ou rascunho e ignora no status CLOSED", () => {
    const partial: EventFormValues = {
      ...baseline,
      allCongregations: false,
      congregationIds: ["c-2", "c-1"],
    };

    expect(planEventSave(partial, baseline, access("OPEN", false))).toEqual([
      { kind: "update-event", fields: { allCongregations: false, congregationIds: ["c-1", "c-2"] } },
    ]);
    expect(planEventSave(partial, baseline, access("CLOSED"))).toEqual([]);

    const reordered: EventFormValues = { ...partial, congregationIds: ["c-1", "c-2"] };
    expect(planEventSave(reordered, partial, access("OPEN"))).toEqual([]);

    const backToAll: EventFormValues = { ...baseline, allCongregations: true, congregationIds: ["c-1", "c-2"] };
    expect(planEventSave(backToAll, partial, access("OPEN"))).toEqual([
      { kind: "update-event", fields: { allCongregations: true } },
    ]);
  });
});

describe("runSaveSteps", () => {
  const steps: SaveStep[] = [
    { kind: "update-event", fields: { title: "A" } },
    { kind: "add-day", rowIndex: 1, day: { date: "2026-10-25", departureTime: "06:00", returnTime: "18:00" } },
    { kind: "remove-day", dayId: "day-2" },
  ];

  it("executa todos os passos e devolve o id do dia criado", async () => {
    const execute = vi.fn(async (step: SaveStep) =>
      step.kind === "add-day" ? { success: true as const, createdDayId: "day-9" } : { success: true as const },
    );

    const result = await runSaveSteps(steps, execute, () => ({ error: "Rejeitado.", status: 500 }));

    expect(result.ok).toBe(true);
    expect(result.completed.map((item) => item.createdDayId)).toEqual([undefined, "day-9", undefined]);
  });

  it("trata a rejeição de um passo como falha dele e guarda o que já passou", async () => {
    const execute = vi.fn(async (step: SaveStep) => {
      if (step.kind === "add-day") throw new Error("fetch failed");

      return { success: true as const };
    });

    const result = await runSaveSteps(steps, execute, (error) => ({ error: (error as Error).message }));

    expect(result).toMatchObject({ ok: false, failedStep: steps[1], failure: { error: "fetch failed" } });
    expect(result.completed).toHaveLength(1);
  });

  it("para na primeira falha e guarda o que já foi feito", async () => {
    const execute = vi.fn(async (step: SaveStep) =>
      step.kind === "add-day"
        ? { success: false as const, failure: { error: "Já existe um dia nesta data.", status: 409 } }
        : { success: true as const },
    );

    const result = await runSaveSteps(steps, execute, () => ({ error: "Rejeitado.", status: 500 }));

    expect(result).toMatchObject({ ok: false, failedStep: steps[1], failure: { status: 409 } });
    expect(result.completed).toHaveLength(1);
    expect(execute).toHaveBeenCalledTimes(2);
  });
});

describe("applyCompletedSteps", () => {
  it("passa a tratar como salvo o que a API já aceitou, com o id do dia criado", () => {
    const values: EventFormValues = {
      ...baseline,
      title: "Novo",
      days: [...baseline.days, buildEmptyDay({ date: "2026-10-25", departureTime: "07:00" })],
    };
    const completed = [
      { step: { kind: "update-event", fields: { title: "Novo" } } as const },
      {
        step: {
          kind: "add-day",
          rowIndex: 2,
          day: { date: "2026-10-25", departureTime: "07:00", returnTime: "18:00" },
        } as const,
        createdDayId: "day-9",
      },
      { step: { kind: "update-day", dayId: "day-1", times: { returnTime: "19:00" } } as const },
      { step: { kind: "remove-day", dayId: "day-2" } as const },
    ];

    const next = applyCompletedSteps(baseline, values, completed);

    expect(next.title).toBe("Novo");
    expect(next.days.map((day) => [day.id, day.returnTime])).toEqual([
      ["day-1", "19:00"],
      ["day-9", "18:00"],
    ]);
  });
});
