import { describe, expect, it } from "vitest";

import { EVENT_DAY_STATUSES, EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";

import {
  buildCreateDefaultValues,
  buildEditValues,
  buildEmptyDay,
  eventFormSchema,
  getMaxEventDays,
  type EventFormValues,
} from "./event-form-schema";

function buildValues(overrides: Partial<EventFormValues> = {}): EventFormValues {
  return {
    ...buildCreateDefaultValues(),
    title: "Assembleia de Circuito",
    venue: "Salão Central",
    ticketPrice: "40",
    registrationDeadline: "2026-10-12",
    paymentDeadline: "2026-10-19",
    days: [buildEmptyDay({ date: "2026-10-23" })],
    ...overrides,
  };
}

function issuePaths(values: EventFormValues): string[] {
  const result = eventFormSchema.safeParse(values);

  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("eventFormSchema", () => {
  it("aceita um evento completo", () => {
    expect(eventFormSchema.safeParse(buildValues()).success).toBe(true);
  });

  it("não aceita o formulário vazio e aponta cada campo", () => {
    const paths = issuePaths(buildCreateDefaultValues());

    expect(paths).toEqual(
      expect.arrayContaining([
        "title",
        "venue",
        "ticketPrice",
        "registrationDeadline",
        "paymentDeadline",
        "days.0.date",
      ]),
    );
  });

  it.each(["abc", "40,555", "-3"])("recusa o valor por dia %s", (ticketPrice) => {
    expect(issuePaths(buildValues({ ticketPrice }))).toContain("ticketPrice");
  });

  it.each(["40", "40,50", "40.5"])("aceita o valor por dia %s", (ticketPrice) => {
    expect(issuePaths(buildValues({ ticketPrice }))).toEqual([]);
  });

  it("recusa horário fora do formato", () => {
    const days = [buildEmptyDay({ date: "2026-10-23", departureTime: "6h" })];

    expect(issuePaths(buildValues({ days }))).toContain("days.0.departureTime");
  });

  it("recusa duas datas iguais e aponta a repetida", () => {
    const days = [buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay({ date: "2026-10-23" })];

    expect(issuePaths(buildValues({ type: EVENT_TYPES.REGIONAL_CONVENTION, days }))).toEqual(["days.1.date"]);
  });

  it("limita a assembleia a um dia", () => {
    const days = [buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay({ date: "2026-10-24" })];

    expect(issuePaths(buildValues({ days }))).toEqual(["days"]);
  });

  it("limita os tipos Outro e congresso a 14 dias", () => {
    const days = Array.from({ length: 14 }, (_, index) => buildEmptyDay({ date: `2026-10-${10 + index}` }));
    const manyDays = Array.from({ length: 15 }, (_, index) => buildEmptyDay({ date: `2026-10-${10 + index}` }));

    expect(issuePaths(buildValues({ type: EVENT_TYPES.OTHER, days }))).toEqual([]);
    expect(issuePaths(buildValues({ type: EVENT_TYPES.OTHER, days: manyDays }))).toEqual(["days"]);
    expect(issuePaths(buildValues({ type: EVENT_TYPES.REGIONAL_CONVENTION, days: manyDays }))).toEqual(["days"]);
  });

  it("só aplica o teto de dias quando há dia novo: o congresso antigo de 15 dias segue editável", () => {
    const saved = Array.from({ length: 15 }, (_, index) =>
      buildEmptyDay({ id: `day-${index}`, date: `2026-10-${10 + index}` }),
    );

    expect(issuePaths(buildValues({ type: EVENT_TYPES.REGIONAL_CONVENTION, days: saved }))).toEqual([]);
    expect(
      issuePaths(
        buildValues({
          type: EVENT_TYPES.REGIONAL_CONVENTION,
          days: [...saved, buildEmptyDay({ date: "2026-11-30" })],
        }),
      ),
    ).toEqual(["days"]);
  });

  it("exige pelo menos um dia", () => {
    expect(issuePaths(buildValues({ days: [] }))).toEqual(["days"]);
  });

  it("exige pelo menos uma congregação quando todas as congregações está desligado", () => {
    expect(issuePaths(buildValues({ allCongregations: false, congregationIds: [] }))).toEqual(["congregationIds"]);
    expect(issuePaths(buildValues({ allCongregations: false, congregationIds: ["c-1"] }))).toEqual([]);
  });
});

describe("getMaxEventDays", () => {
  it("devolve o teto de cada tipo: 1 na assembleia e 14 nos demais", () => {
    expect(getMaxEventDays(EVENT_TYPES.ASSEMBLY)).toBe(1);
    expect(getMaxEventDays(EVENT_TYPES.OTHER)).toBe(14);
    expect(getMaxEventDays(EVENT_TYPES.REGIONAL_CONVENTION)).toBe(14);
  });
});

describe("buildEditValues", () => {
  const event = {
    id: "event-1",
    title: "Congresso 2026",
    type: EVENT_TYPES.REGIONAL_CONVENTION,
    ticketPrice: "40.00",
    status: EVENT_STATUSES.OPEN,
    registrationDeadline: "2026-10-13T02:59:59.999Z",
    paymentDeadline: "2026-10-20T02:59:59.999Z",
    venue: "Salão de Assembleias",
    address: null,
    city: null,
    state: null,
    observations: null,
    days: [
      {
        id: "day-2",
        dayNumber: 2,
        date: "2026-10-24T00:00:00.000Z",
        label: "Dia 2",
        departureTime: "06:30",
        returnTime: "18:30",
        status: EVENT_DAY_STATUSES.ACTIVE,
        eventId: "event-1",
      },
      {
        id: "day-1",
        dayNumber: 1,
        date: "2026-10-23T00:00:00.000Z",
        label: "Dia 1",
        departureTime: "06:00",
        returnTime: "18:00",
        status: EVENT_DAY_STATUSES.CANCELLED,
        eventId: "event-1",
      },
    ],
  } as Event;

  it("lê os prazos no dia de São Paulo, ordena os dias e corta a hora da data", () => {
    expect(buildEditValues(event)).toEqual({
      type: EVENT_TYPES.REGIONAL_CONVENTION,
      title: "Congresso 2026",
      venue: "Salão de Assembleias",
      ticketPrice: "40.00",
      registrationDeadline: "2026-10-12",
      paymentDeadline: "2026-10-19",
      observations: "",
      allCongregations: true,
      congregationIds: [],
      days: [
        { id: "day-1", status: "CANCELLED", date: "2026-10-23", departureTime: "06:00", returnTime: "18:00" },
        { id: "day-2", status: "ACTIVE", date: "2026-10-24", departureTime: "06:30", returnTime: "18:30" },
      ],
    });
  });

  it("lê congregações participantes quando allCongregations é false e ordena os IDs", () => {
    const edited = buildEditValues({
      ...event,
      allCongregations: false,
      congregationIds: ["c-2", "c-1"],
    });

    expect(edited.allCongregations).toBe(false);
    expect(edited.congregationIds).toEqual(["c-1", "c-2"]);
  });
});
