import { describe, expect, it } from "vitest";

import { OCCUPANCY_DAY_STATUSES, OCCUPANCY_SEVERITIES, type EventDayOccupancy } from "@/entities/bus";

import { buildDayOptions, buildPreview, findActiveDayIds, keepActiveDayIds } from "./add-buses-days";

function buildDay(overrides: Partial<EventDayOccupancy> = {}, busCount = 1): EventDayOccupancy {
  const capacity = busCount * 46;

  return {
    id: "fri",
    date: "2026-10-23T00:00:00.000Z",
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:30",
    returnTime: "18:30",
    passengers: 23,
    capacity,
    occupied: 23,
    free: capacity - 23,
    withoutSeat: 0,
    buses: Array.from({ length: busCount }, (_, index) => ({
      id: `bus-${index + 1}`,
      number: index + 1,
      label: null,
      capacity: 46,
      occupiedSeats: [],
    })),
    ...overrides,
  };
}

const cancelledDay = buildDay({
  id: "sat",
  date: "2026-10-24T00:00:00.000Z",
  status: OCCUPANCY_DAY_STATUSES.CANCELLED,
});

describe("buildDayOptions", () => {
  it("mostra o dia da semana e o percentual ocupado", () => {
    expect(buildDayOptions([buildDay()])).toEqual([
      { id: "fri", name: "Sexta", hint: "50% ocupado", isDisabled: false },
    ]);
  });

  it("desabilita o dia cancelado e avisa quando não há ônibus", () => {
    const [empty, cancelled] = buildDayOptions([buildDay({ occupied: 0 }, 0), cancelledDay]);

    expect(empty).toMatchObject({ hint: "Sem ônibus", isDisabled: false });
    expect(cancelled).toMatchObject({ name: "Sábado", hint: "Dia cancelado", isDisabled: true });
  });

  it("acrescenta a data quando o evento repete o dia da semana", () => {
    const options = buildDayOptions([buildDay(), buildDay({ id: "next", date: "2026-10-30T00:00:00.000Z" })]);

    expect(options.map((option) => option.name)).toEqual(["Sexta, 23/10", "Sexta, 30/10"]);
  });
});

describe("findActiveDayIds", () => {
  it("devolve os dias ativos, sem o cancelado", () => {
    expect(findActiveDayIds([buildDay(), cancelledDay, buildDay({ id: "sun" })])).toEqual(["fri", "sun"]);
    expect(findActiveDayIds([cancelledDay])).toEqual([]);
  });
});

describe("keepActiveDayIds", () => {
  it("tira o dia cancelado e o que não é do evento", () => {
    expect(keepActiveDayIds(["sat", "fri", "other"], [buildDay(), cancelledDay])).toEqual(["fri"]);
  });
});

describe("buildPreview", () => {
  it("soma os ônibus só no dia escolhido e recalcula a ocupação dele", () => {
    const days = [buildDay(), buildDay({ id: "sun", date: "2026-10-25T00:00:00.000Z" })];
    const [friday, sunday] = buildPreview(days, ["fri"], 1);

    expect(friday).toMatchObject({ name: "Sex", isSelected: true, busesBefore: 1, busesAfter: 2, percentage: 25 });
    expect(sunday).toMatchObject({ name: "Dom", isSelected: false, busesBefore: 1, busesAfter: 1, percentage: 50 });
  });

  it("conta quem estava sem poltrona, que a API aloca nos ônibus novos", () => {
    const day = buildDay({ passengers: 80, occupied: 46, withoutSeat: 34 });

    expect(buildPreview([day], ["fri"], 1)[0]).toMatchObject({
      percentage: 86,
      severity: OCCUPANCY_SEVERITIES.WARNING,
    });
  });

  it("não passa de 100% quando os ônibus novos ainda não bastam", () => {
    const day = buildDay({ passengers: 200, occupied: 46, withoutSeat: 154 });

    expect(buildPreview([day], ["fri"], 1)[0]).toMatchObject({
      percentage: 100,
      severity: OCCUPANCY_SEVERITIES.CRITICAL,
    });
  });

  it("deixa sem percentual o dia que continua sem ônibus e tira o cancelado", () => {
    const rows = buildPreview([buildDay({ occupied: 0 }, 0), cancelledDay], [], 1);

    expect(rows).toHaveLength(1);
    expect(rows[0].percentage).toBeNull();
  });
});
