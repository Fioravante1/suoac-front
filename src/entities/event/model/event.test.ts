import { describe, expect, it } from "vitest";

import {
  EVENT_DAY_STATUSES,
  EVENT_STATUSES,
  canCancelEventDay,
  canAddEventBuses,
  canCancelEventStatus,
  canEnrollPassengers,
  canUpdateEventDayTimes,
  daysUntilEventDeadline,
  isCongregationParticipating,
  formatEventCityState,
  isWithinReopenWindow,
  formatEventDeadline,
  getActiveEventDays,
  getEventPeriod,
  getEventToday,
  isEventVisibleTo,
  isLastActiveDayInEvent,
  sortEventsByPeriod,
  toEventCalendarDate,
  toEventViewer,
  type EventDayInEvent,
} from "./event";

function buildDay(date: string, status: EventDayInEvent["status"] = EVENT_DAY_STATUSES.ACTIVE): EventDayInEvent {
  return {
    id: `day-${date}`,
    dayNumber: 1,
    date: `${date}T00:00:00.000Z`,
    label: "Dia 1",
    departureTime: "06:00",
    returnTime: "18:00",
    status,
    eventId: "event-1",
  };
}

describe("canUpdateEventDayTimes", () => {
  it("retorna true para evento DRAFT com dia ACTIVE", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.DRAFT, EVENT_DAY_STATUSES.ACTIVE)).toBe(true);
  });

  it("retorna true para evento OPEN com dia ACTIVE", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.OPEN, EVENT_DAY_STATUSES.ACTIVE)).toBe(true);
  });

  it("retorna false para evento CLOSED com dia ACTIVE", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.CLOSED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });

  it("retorna false para evento FINISHED com dia ACTIVE", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.FINISHED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });

  it("retorna false para evento DRAFT com dia CANCELLED", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.DRAFT, EVENT_DAY_STATUSES.CANCELLED)).toBe(false);
  });

  it("retorna false para evento OPEN com dia CANCELLED", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.OPEN, EVENT_DAY_STATUSES.CANCELLED)).toBe(false);
  });

  it("retorna false para evento CANCELLED", () => {
    expect(canUpdateEventDayTimes(EVENT_STATUSES.CANCELLED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });
});

describe("canCancelEventDay", () => {
  it("retorna false para evento DRAFT com dia ACTIVE", () => {
    expect(canCancelEventDay(EVENT_STATUSES.DRAFT, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });

  it("retorna true para evento OPEN com dia ACTIVE", () => {
    expect(canCancelEventDay(EVENT_STATUSES.OPEN, EVENT_DAY_STATUSES.ACTIVE)).toBe(true);
  });

  it("retorna false para evento CLOSED com dia ACTIVE", () => {
    expect(canCancelEventDay(EVENT_STATUSES.CLOSED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });

  it("retorna false para evento FINISHED com dia ACTIVE", () => {
    expect(canCancelEventDay(EVENT_STATUSES.FINISHED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });

  it("retorna false para evento DRAFT com dia CANCELLED", () => {
    expect(canCancelEventDay(EVENT_STATUSES.DRAFT, EVENT_DAY_STATUSES.CANCELLED)).toBe(false);
  });

  it("retorna false para evento OPEN com dia CANCELLED", () => {
    expect(canCancelEventDay(EVENT_STATUSES.OPEN, EVENT_DAY_STATUSES.CANCELLED)).toBe(false);
  });

  it("retorna false para evento CANCELLED", () => {
    expect(canCancelEventDay(EVENT_STATUSES.CANCELLED, EVENT_DAY_STATUSES.ACTIVE)).toBe(false);
  });
});

describe("canEnrollPassengers", () => {
  it("retorna false para DRAFT", () => {
    expect(canEnrollPassengers(EVENT_STATUSES.DRAFT)).toBe(false);
  });

  it("retorna true para OPEN", () => {
    expect(canEnrollPassengers(EVENT_STATUSES.OPEN)).toBe(true);
  });

  it("retorna false para CLOSED", () => {
    expect(canEnrollPassengers(EVENT_STATUSES.CLOSED)).toBe(false);
  });

  it("retorna false para FINISHED", () => {
    expect(canEnrollPassengers(EVENT_STATUSES.FINISHED)).toBe(false);
  });

  it("retorna false para CANCELLED", () => {
    expect(canEnrollPassengers(EVENT_STATUSES.CANCELLED)).toBe(false);
  });
});

describe("canAddEventBuses", () => {
  it("aceita ônibus até o evento terminar, inclusive com as inscrições encerradas", () => {
    expect(canAddEventBuses(EVENT_STATUSES.DRAFT)).toBe(true);
    expect(canAddEventBuses(EVENT_STATUSES.OPEN)).toBe(true);
    expect(canAddEventBuses(EVENT_STATUSES.CLOSED)).toBe(true);
  });

  it("recusa no evento finalizado ou cancelado, como a API", () => {
    expect(canAddEventBuses(EVENT_STATUSES.FINISHED)).toBe(false);
    expect(canAddEventBuses(EVENT_STATUSES.CANCELLED)).toBe(false);
  });
});

describe("canCancelEventStatus", () => {
  it("retorna false para DRAFT", () => {
    expect(canCancelEventStatus(EVENT_STATUSES.DRAFT)).toBe(false);
  });

  it("retorna true para OPEN", () => {
    expect(canCancelEventStatus(EVENT_STATUSES.OPEN)).toBe(true);
  });

  it("retorna false para CLOSED", () => {
    expect(canCancelEventStatus(EVENT_STATUSES.CLOSED)).toBe(false);
  });

  it("retorna false para FINISHED", () => {
    expect(canCancelEventStatus(EVENT_STATUSES.FINISHED)).toBe(false);
  });

  it("retorna false para CANCELLED", () => {
    expect(canCancelEventStatus(EVENT_STATUSES.CANCELLED)).toBe(false);
  });
});

describe("isEventVisibleTo", () => {
  const circuitUser = { circuitId: "circuit-1", isCircuitUser: true };
  const congregationUser = { circuitId: "circuit-1", isCircuitUser: false };

  it("mostra o evento publicado do próprio circuito para qualquer papel", () => {
    const event = { circuitId: "circuit-1", status: EVENT_STATUSES.OPEN };

    expect(isEventVisibleTo(event, circuitUser)).toBe(true);
    expect(isEventVisibleTo(event, congregationUser)).toBe(true);
  });

  it("mostra o rascunho só para os papéis do circuito", () => {
    const draft = { circuitId: "circuit-1", status: EVENT_STATUSES.DRAFT };

    expect(isEventVisibleTo(draft, circuitUser)).toBe(true);
    expect(isEventVisibleTo(draft, congregationUser)).toBe(false);
  });

  it("esconde o evento de outro circuito, mesmo dos papéis do circuito", () => {
    const event = { circuitId: "circuit-2", status: EVENT_STATUSES.OPEN };

    expect(isEventVisibleTo(event, circuitUser)).toBe(false);
  });
});

describe("isLastActiveDayInEvent", () => {
  const baseDay: EventDayInEvent = {
    id: "day-1",
    dayNumber: 1,
    date: "2026-07-10T00:00:00.000Z",
    label: "Dia 1",
    departureTime: "06:00",
    returnTime: "18:00",
    status: EVENT_DAY_STATUSES.ACTIVE,
    eventId: "event-1",
  };

  it("retorna true quando há exatamente 1 dia ativo", () => {
    const days: EventDayInEvent[] = [baseDay, { ...baseDay, id: "day-2", status: EVENT_DAY_STATUSES.CANCELLED }];

    expect(isLastActiveDayInEvent(days)).toBe(true);
  });

  it("retorna false quando há 0 dias ativos", () => {
    const days: EventDayInEvent[] = [
      { ...baseDay, status: EVENT_DAY_STATUSES.CANCELLED },
      { ...baseDay, id: "day-2", status: EVENT_DAY_STATUSES.CANCELLED },
    ];

    expect(isLastActiveDayInEvent(days)).toBe(false);
  });

  it("retorna false quando há 2 ou mais dias ativos", () => {
    const days: EventDayInEvent[] = [baseDay, { ...baseDay, id: "day-2" }];

    expect(isLastActiveDayInEvent(days)).toBe(false);
  });

  it("retorna false para lista vazia", () => {
    expect(isLastActiveDayInEvent([])).toBe(false);
  });
});

describe("toEventViewer", () => {
  it("marca os papéis do circuito, que enxergam rascunho", () => {
    expect(toEventViewer({ circuitId: "circuit-1", role: "CIRCUIT_ASSISTANT" })).toEqual({
      circuitId: "circuit-1",
      isCircuitUser: true,
    });
  });

  it("não marca os papéis da congregação", () => {
    expect(toEventViewer({ circuitId: "circuit-1", role: "CONGREGATION_COORDINATOR" })).toEqual({
      circuitId: "circuit-1",
      isCircuitUser: false,
    });
  });
});

describe("getEventPeriod", () => {
  it("vai do primeiro ao último dia ativo", () => {
    const days = [buildDay("2026-10-23"), buildDay("2026-10-24"), buildDay("2026-10-25")];

    expect(getEventPeriod(days)).toEqual({ start: "2026-10-23T00:00:00.000Z", end: "2026-10-25T00:00:00.000Z" });
  });

  it("deixa de fora os dias cancelados", () => {
    const days = [buildDay("2026-10-23"), buildDay("2026-10-24"), buildDay("2026-10-25", EVENT_DAY_STATUSES.CANCELLED)];

    expect(getEventPeriod(days)).toEqual({ start: "2026-10-23T00:00:00.000Z", end: "2026-10-24T00:00:00.000Z" });
  });

  it("sem nenhum dia ativo, como no evento cancelado, conta todos os dias", () => {
    const days = [
      buildDay("2026-08-08", EVENT_DAY_STATUSES.CANCELLED),
      buildDay("2026-08-09", EVENT_DAY_STATUSES.CANCELLED),
    ];

    expect(getEventPeriod(days)).toEqual({ start: "2026-08-08T00:00:00.000Z", end: "2026-08-09T00:00:00.000Z" });
  });

  it("não depende da ordem em que os dias chegam", () => {
    const days = [buildDay("2026-10-25"), buildDay("2026-10-23")];

    expect(getEventPeriod(days)).toEqual({ start: "2026-10-23T00:00:00.000Z", end: "2026-10-25T00:00:00.000Z" });
  });

  it("evento sem dias não tem período", () => {
    expect(getEventPeriod([])).toBeNull();
  });
});

describe("sortEventsByPeriod", () => {
  it("ordena do evento mais recente para o mais antigo, pelo primeiro dia", () => {
    const events = [
      { id: "marco", days: [buildDay("2026-03-15")] },
      { id: "novembro", days: [buildDay("2026-11-14")] },
      { id: "outubro", days: [buildDay("2026-10-23"), buildDay("2026-10-25")] },
    ];

    expect(sortEventsByPeriod(events).map((event) => event.id)).toEqual(["novembro", "outubro", "marco"]);
  });

  it("põe no fim os eventos sem dias, na ordem em que vieram", () => {
    const events = [
      { id: "sem-dias-1", days: [] },
      { id: "outubro", days: [buildDay("2026-10-23")] },
      { id: "sem-dias-2" },
    ];

    expect(sortEventsByPeriod(events).map((event) => event.id)).toEqual(["outubro", "sem-dias-1", "sem-dias-2"]);
  });

  it("não altera a lista recebida", () => {
    const events = [
      { id: "marco", days: [buildDay("2026-03-15")] },
      { id: "novembro", days: [buildDay("2026-11-14")] },
    ];

    sortEventsByPeriod(events);

    expect(events.map((event) => event.id)).toEqual(["marco", "novembro"]);
  });
});

describe("toEventCalendarDate", () => {
  it("lê o prazo gravado pela API como o dia dele em São Paulo, e não o dia seguinte do UTC", () => {
    expect(toEventCalendarDate("2026-10-13T02:59:59.999Z")).toBe("2026-10-12");
  });

  it("lê um instante da noite em São Paulo no dia de lá, quando em UTC já é o dia seguinte", () => {
    expect(toEventCalendarDate("2026-09-22T01:30:00.000Z")).toBe("2026-09-21");
  });

  it("lê um prazo antigo, gravado à meia-noite UTC, como a véspera, que é quando ele vencia", () => {
    expect(toEventCalendarDate("2026-10-12T00:00:00.000Z")).toBe("2026-10-11");
  });
});

describe("getEventToday", () => {
  it("devolve o dia de calendário em São Paulo", () => {
    expect(getEventToday(new Date("2026-10-07T15:00:00.000Z"))).toBe("2026-10-07");
  });

  it("ainda é o mesmo dia às 22h de São Paulo, quando em UTC já é o seguinte", () => {
    expect(getEventToday(new Date("2026-10-08T01:00:00.000Z"))).toBe("2026-10-07");
  });
});

describe("daysUntilEventDeadline", () => {
  // "Inscrições até 12/10", como a API grava o prazo.
  const deadline = "2026-10-13T02:59:59.999Z";

  it("conta os dias de calendário até o prazo, em São Paulo", () => {
    expect(daysUntilEventDeadline(deadline, "2026-10-07")).toBe(5);
  });

  it("dá 0 no próprio dia do prazo e negativo depois dele", () => {
    expect(daysUntilEventDeadline(deadline, "2026-10-12")).toBe(0);
    expect(daysUntilEventDeadline(deadline, "2026-10-14")).toBe(-2);
  });
});

describe("isWithinReopenWindow", () => {
  // "Inscrições até 12/10" e o evento de 23 a 25/10.
  const event = {
    registrationDeadline: "2026-10-13T02:59:59.999Z",
    days: [buildDay("2026-10-23"), buildDay("2026-10-24"), buildDay("2026-10-25")],
  };

  it("deixa reabrir antes do prazo, inclusive no próprio dia dele", () => {
    expect(isWithinReopenWindow(event, "2026-10-07")).toBe(true);
    expect(isWithinReopenWindow(event, "2026-10-12")).toBe(true);
  });

  it("não deixa reabrir depois do prazo", () => {
    expect(isWithinReopenWindow(event, "2026-10-13")).toBe(false);
  });

  it("não deixa reabrir o evento que já terminou, mesmo com o prazo posto depois dele", () => {
    const lateDeadline = { ...event, registrationDeadline: "2026-10-31T02:59:59.999Z" };

    expect(isWithinReopenWindow(lateDeadline, "2026-10-25")).toBe(true);
    expect(isWithinReopenWindow(lateDeadline, "2026-10-26")).toBe(false);
  });

  it("conta o dia cancelado, como a API, e não deixa reabrir sem dias", () => {
    const lastDayCancelled = {
      ...event,
      registrationDeadline: "2026-10-31T02:59:59.999Z",
      days: [buildDay("2026-10-23"), buildDay("2026-10-25", EVENT_DAY_STATUSES.CANCELLED)],
    };

    expect(isWithinReopenWindow(lastDayCancelled, "2026-10-25")).toBe(true);
    expect(isWithinReopenWindow({ ...event, days: [] }, "2026-10-07")).toBe(false);
  });
});

describe("getActiveEventDays", () => {
  it("deixa de fora os dias cancelados e ordena os ativos por data", () => {
    const days = [buildDay("2026-10-25"), buildDay("2026-10-24", EVENT_DAY_STATUSES.CANCELLED), buildDay("2026-10-23")];

    expect(getActiveEventDays(days).map((day) => day.date)).toEqual([
      "2026-10-23T00:00:00.000Z",
      "2026-10-25T00:00:00.000Z",
    ]);
  });
});

describe("formatEventDeadline", () => {
  it("escreve o prazo no dia dele em São Paulo, e não no dia seguinte do UTC", () => {
    expect(formatEventDeadline("2026-10-13T02:59:59.999Z")).toBe("12/10/2026");
  });
});

describe("formatEventCityState", () => {
  it.each([
    ["cidade e UF", { city: "Campinas", state: "SP" }, ", ", "Campinas, SP"],
    ["o separador pedido", { city: "Campinas", state: "SP" }, "/", "Campinas/SP"],
    ["só a cidade", { city: "Campinas", state: null }, ", ", "Campinas"],
    ["nada, no evento do formulário novo", { city: null, state: null }, ", ", ""],
    ["nada, com texto em branco", { city: " ", state: "" }, ", ", ""],
  ])("escreve %s", (_case, place, separator, expected) => {
    expect(formatEventCityState(place, separator)).toBe(expected);
  });
});

describe("isCongregationParticipating", () => {
  it("vale para qualquer congregação quando todas participam", () => {
    expect(isCongregationParticipating({}, "g1")).toBe(true);
    expect(isCongregationParticipating({ allCongregations: true, congregationIds: [] }, "g1")).toBe(true);
  });

  it("vale só para as escolhidas quando nem todas participam", () => {
    expect(isCongregationParticipating({ allCongregations: false, congregationIds: ["g1"] }, "g1")).toBe(true);
    expect(isCongregationParticipating({ allCongregations: false, congregationIds: ["g1"] }, "g2")).toBe(false);
    expect(isCongregationParticipating({ allCongregations: false }, "g1")).toBe(false);
  });
});
