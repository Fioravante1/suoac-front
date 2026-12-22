import { describe, expect, it } from "vitest";

import { EVENT_DAY_STATUSES, EVENT_STATUSES, EVENT_TYPES, EVENT_UPDATE_FIELDS } from "@/entities/event";

import { buildEmptyDay } from "../event-form-schema";

import {
  canAddDay,
  canCancelDay,
  canCancelEvent,
  canDeleteDraft,
  canEditDayDate,
  canEditDayTimes,
  canRemoveDay,
  getFieldLock,
  getRiskZoneKind,
  type EventFormAccess,
} from "./event-form-rules";

const create: EventFormAccess = { mode: "create", isCoordinator: false };

function edit(status: (typeof EVENT_STATUSES)[keyof typeof EVENT_STATUSES], isCoordinator = true): EventFormAccess {
  return { mode: "edit", status, isCoordinator };
}

const savedDay = buildEmptyDay({ id: "day-1", date: "2026-10-23" });
const newDay = buildEmptyDay({ date: "2026-10-24" });

describe("getFieldLock", () => {
  it("não trava nada ao criar", () => {
    expect(getFieldLock(create, EVENT_UPDATE_FIELDS.TITLE)).toBeNull();
  });

  it("libera todos os campos no rascunho", () => {
    expect(getFieldLock(edit(EVENT_STATUSES.DRAFT, false), EVENT_UPDATE_FIELDS.REGISTRATION_DEADLINE)).toBeNull();
  });

  it("trava, em evento com inscrições encerradas, tudo menos as observações", () => {
    const closed = edit(EVENT_STATUSES.CLOSED);

    expect(getFieldLock(closed, EVENT_UPDATE_FIELDS.OBSERVATIONS)).toBeNull();
    expect(getFieldLock(closed, EVENT_UPDATE_FIELDS.TITLE)).toBe("status");
    expect(getFieldLock(closed, EVENT_UPDATE_FIELDS.TICKET_PRICE)).toBe("status");
  });

  it("trava os prazos do evento aberto para o assistente, sem travar o coordenador", () => {
    expect(getFieldLock(edit(EVENT_STATUSES.OPEN, false), EVENT_UPDATE_FIELDS.PAYMENT_DEADLINE)).toBe("coordinator");
    expect(getFieldLock(edit(EVENT_STATUSES.OPEN, true), EVENT_UPDATE_FIELDS.PAYMENT_DEADLINE)).toBeNull();
    expect(getFieldLock(edit(EVENT_STATUSES.OPEN, false), EVENT_UPDATE_FIELDS.TITLE)).toBeNull();
    expect(getFieldLock(edit(EVENT_STATUSES.OPEN, false), EVENT_UPDATE_FIELDS.ALL_CONGREGATIONS)).toBeNull();
    expect(getFieldLock(edit(EVENT_STATUSES.OPEN, false), EVENT_UPDATE_FIELDS.CONGREGATION_IDS)).toBeNull();
    expect(getFieldLock(edit(EVENT_STATUSES.CLOSED, true), EVENT_UPDATE_FIELDS.CONGREGATION_IDS)).toBe("status");
  });
});

describe("canAddDay", () => {
  it("acrescenta dias de congresso ao criar, até o teto", () => {
    expect(canAddDay(create, EVENT_TYPES.REGIONAL_CONVENTION, [newDay])).toBe(true);
    expect(
      canAddDay(
        create,
        EVENT_TYPES.OTHER,
        Array.from({ length: 14 }, () => newDay),
      ),
    ).toBe(false);
  });

  it("não acrescenta a uma assembleia que já tem um dia ativo", () => {
    expect(canAddDay(create, EVENT_TYPES.ASSEMBLY, [newDay])).toBe(false);
    expect(canAddDay(edit(EVENT_STATUSES.OPEN), EVENT_TYPES.ASSEMBLY, [savedDay])).toBe(false);
  });

  it("não acrescenta o 15º dia a um evento salvo, contando os dias cancelados", () => {
    const days = Array.from({ length: 14 }, (_, index) =>
      buildEmptyDay({
        id: `day-${index}`,
        status: index === 0 ? EVENT_DAY_STATUSES.CANCELLED : EVENT_DAY_STATUSES.ACTIVE,
      }),
    );

    expect(canAddDay(edit(EVENT_STATUSES.OPEN), EVENT_TYPES.OTHER, days)).toBe(false);
    expect(canAddDay(edit(EVENT_STATUSES.OPEN), EVENT_TYPES.OTHER, days.slice(1))).toBe(true);
  });

  it("acrescenta em rascunho e em evento aberto, e em nenhum outro status", () => {
    const days = [savedDay];

    expect(canAddDay(edit(EVENT_STATUSES.DRAFT), EVENT_TYPES.OTHER, days)).toBe(true);
    expect(canAddDay(edit(EVENT_STATUSES.OPEN), EVENT_TYPES.OTHER, days)).toBe(true);
    expect(canAddDay(edit(EVENT_STATUSES.CLOSED), EVENT_TYPES.OTHER, days)).toBe(false);
  });
});

describe("canRemoveDay", () => {
  it("nunca tira o último dia", () => {
    expect(canRemoveDay(create, newDay, 1)).toBe(false);
  });

  it("tira o dia ainda não salvo, mesmo em evento aberto", () => {
    expect(canRemoveDay(create, newDay, 2)).toBe(true);
    expect(canRemoveDay(edit(EVENT_STATUSES.OPEN), newDay, 2)).toBe(true);
  });

  it("tira o dia salvo só em rascunho", () => {
    expect(canRemoveDay(edit(EVENT_STATUSES.DRAFT), savedDay, 2)).toBe(true);
    expect(canRemoveDay(edit(EVENT_STATUSES.OPEN), savedDay, 2)).toBe(false);
  });
});

describe("dias salvos", () => {
  it("edita os horários do dia ativo em rascunho e em evento aberto", () => {
    expect(canEditDayTimes(edit(EVENT_STATUSES.DRAFT), savedDay)).toBe(true);
    expect(canEditDayTimes(edit(EVENT_STATUSES.OPEN), savedDay)).toBe(true);
    expect(canEditDayTimes(edit(EVENT_STATUSES.CLOSED), savedDay)).toBe(false);
    expect(canEditDayTimes(edit(EVENT_STATUSES.OPEN), { ...savedDay, status: EVENT_DAY_STATUSES.CANCELLED })).toBe(
      false,
    );
  });

  it("escolhe a data só do dia novo", () => {
    expect(canEditDayDate(newDay)).toBe(true);
    expect(canEditDayDate(savedDay)).toBe(false);
  });

  it("cancela o dia só em evento aberto e só o Coordenador do arranjo de ônibus no circuito", () => {
    expect(canCancelDay(edit(EVENT_STATUSES.OPEN, true), savedDay)).toBe(true);
    expect(canCancelDay(edit(EVENT_STATUSES.OPEN, false), savedDay)).toBe(false);
    expect(canCancelDay(edit(EVENT_STATUSES.DRAFT, true), savedDay)).toBe(false);
    expect(canCancelDay(edit(EVENT_STATUSES.OPEN, true), newDay)).toBe(false);
    expect(canCancelDay(create, savedDay)).toBe(false);
  });
});

describe("zona de risco", () => {
  it("exclui o rascunho para coordenador e assistente", () => {
    expect(canDeleteDraft(edit(EVENT_STATUSES.DRAFT, true))).toBe(true);
    expect(canDeleteDraft(edit(EVENT_STATUSES.DRAFT, false))).toBe(true);
    expect(canDeleteDraft(edit(EVENT_STATUSES.OPEN))).toBe(false);
    expect(canDeleteDraft(create)).toBe(false);
  });

  it("cancela o evento aberto só para o Coordenador do arranjo de ônibus no circuito", () => {
    expect(canCancelEvent(edit(EVENT_STATUSES.OPEN, true))).toBe(true);
    expect(canCancelEvent(edit(EVENT_STATUSES.OPEN, false))).toBe(false);
    expect(canCancelEvent(edit(EVENT_STATUSES.CLOSED, true))).toBe(false);
    expect(canCancelEvent(edit(EVENT_STATUSES.DRAFT, true))).toBe(false);
  });
});

describe("getRiskZoneKind", () => {
  it("escolhe a zona pelo status e pelo papel", () => {
    expect(getRiskZoneKind(edit(EVENT_STATUSES.DRAFT, false))).toBe("delete");
    expect(getRiskZoneKind(edit(EVENT_STATUSES.OPEN, true))).toBe("cancel");
    expect(getRiskZoneKind(edit(EVENT_STATUSES.OPEN, false))).toBeNull();
    expect(getRiskZoneKind(edit(EVENT_STATUSES.CLOSED, true))).toBeNull();
    expect(getRiskZoneKind(create)).toBeNull();
  });
});
