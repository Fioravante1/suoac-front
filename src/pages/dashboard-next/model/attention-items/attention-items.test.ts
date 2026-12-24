import { describe, expect, it } from "vitest";

import { OCCUPANCY_DAY_STATUSES, type EventOccupancy } from "@/entities/bus";
import { routes } from "@/shared/config";

import { EVENT, FULL_SATURDAY, WITHOUT_BUSES, buildCongregations, buildOccupancyDay } from "../../overview-testing";
import type { OverviewAlert } from "../event-overview";

import { buildAttentionItems } from "./attention-items";

const WITHOUT_SEAT: OverviewAlert = {
  type: "PASSENGERS_WITHOUT_SEAT",
  severity: "critical",
  eventDayId: "saturday",
  dayLabel: "Dia 2",
  withoutSeat: 12,
};

const CAPACITY: OverviewAlert = {
  type: "DAY_CAPACITY",
  severity: "critical",
  eventDayId: "sunday",
  dayLabel: "Dia 3",
  occupied: 90,
  capacity: 92,
  free: 2,
  percentage: 97,
};

function build(alerts: OverviewAlert[], occupancy?: EventOccupancy, canAddBus = true) {
  return buildAttentionItems({
    overview: { congregations: buildCongregations([50, 40]), alerts },
    occupancy,
    eventDays: EVENT.days ?? [],
    canAddBus,
  });
}

function buildWithoutPassengers(names: string[]): OverviewAlert {
  return {
    type: "CONGREGATION_WITHOUT_PASSENGERS",
    severity: "warning",
    count: names.length,
    congregations: names.map((name) => ({ congregationId: name, name })),
  };
}

function buildDeadline(daysRemaining: number, pendingListsCount: number): OverviewAlert {
  return {
    type: "REGISTRATION_DEADLINE",
    severity: "warning",
    registrationDeadline: EVENT.registrationDeadline,
    daysRemaining,
    pendingListsCount,
  };
}

describe("passageiros sem poltrona", () => {
  it("diz o dia, a situação dos ônibus e o que fazer", () => {
    const [item] = build([WITHOUT_SEAT], { days: [FULL_SATURDAY] });

    expect(item).toMatchObject({
      title: "12 passageiros sem poltrona no sábado",
      description: "Os 2 ônibus do dia estão lotados.",
      actions: [
        { kind: "add-bus", dayId: "saturday" },
        { kind: "show-without-seat", day: FULL_SATURDAY },
      ],
    });
  });

  it("usa o singular e o artigo do dia da semana", () => {
    const [item] = build([{ ...WITHOUT_SEAT, eventDayId: "friday", withoutSeat: 1 }], {
      days: [buildOccupancyDay("friday", [46])],
    });

    expect(item.title).toBe("1 passageiro sem poltrona na sexta-feira");
    expect(item.description).toBe("O único ônibus do dia está lotado.");
  });

  it("avisa quando ainda há lugares, e não chama os ônibus de lotados", () => {
    const [item] = build([WITHOUT_SEAT], { days: [buildOccupancyDay("saturday", [45], { withoutSeat: 12 })] });

    expect(item.description).toBe("Ainda há 1 lugar livre nos ônibus do dia.");
  });

  it("aparece com a ocupação fora do ar e com um dia que o evento ainda não trouxe", () => {
    const [item] = build([{ ...WITHOUT_SEAT, eventDayId: "other" }]);

    expect(item.title).toBe("12 passageiros sem poltrona em Dia 2");
    expect(item.actions).toEqual([{ kind: "add-bus", label: "Adicionar ônibus", dayId: "other" }]);
  });

  it("vira um aviso só quando nenhum dia tem ônibus", () => {
    const items = build([{ ...WITHOUT_SEAT, eventDayId: "friday" }, WITHOUT_SEAT, buildDeadline(5, 1)], WITHOUT_BUSES);

    expect(items.map(({ title }) => title)).toEqual(["Nenhum ônibus cadastrado", "Inscrições encerram em 5 dias"]);
    expect(items[0].description).toBe("20 passageiros inscritos ainda estão sem poltrona.");
    expect(items[0].actions).toEqual([{ kind: "add-bus", label: "Adicionar ônibus", dayId: undefined }]);
  });

  it("não conta os inscritos quando há dia cancelado, porque alguns podem ir só nele", () => {
    const cancelled = buildOccupancyDay("sunday", [], { status: OCCUPANCY_DAY_STATUSES.CANCELLED });
    const [item] = build([WITHOUT_SEAT], { days: [...WITHOUT_BUSES.days, cancelled] });

    expect(item.title).toBe("Nenhum ônibus cadastrado");
    expect(item.description).toBe("Os passageiros inscritos ainda estão sem poltrona.");
  });

  it("mantém o aviso do dia sem ônibus quando outro dia tem", () => {
    const [item] = build([WITHOUT_SEAT], {
      days: [buildOccupancyDay("friday", [10]), buildOccupancyDay("saturday", [], { withoutSeat: 12 })],
    });

    expect(item.description).toBe("Nenhum ônibus cadastrado neste dia.");
    expect(item.actions).toHaveLength(1);
  });
});

describe("lotação do dia", () => {
  it("diz quantos lugares restam e sugere mais um ônibus", () => {
    expect(build([CAPACITY])[0]).toMatchObject({
      title: "Domingo com 97% da capacidade",
      description: "Restam 2 lugares de 92. Considere mais um ônibus.",
      actions: [{ kind: "add-bus", dayId: "sunday" }],
    });
  });

  it("trata o dia lotado e o último lugar", () => {
    expect(build([{ ...CAPACITY, free: 0 }])[0].description).toContain("Não há mais lugares livres.");
    expect(build([{ ...CAPACITY, free: 1 }])[0].description).toContain("Resta 1 lugar de 92.");
  });

  it("some quando o mesmo dia já tem gente sem poltrona", () => {
    const items = build([WITHOUT_SEAT, { ...CAPACITY, eventDayId: "saturday" }], { days: [FULL_SATURDAY] });

    expect(items).toHaveLength(1);
  });

  it("não oferece nem sugere ônibus que a API recusaria", () => {
    const [item] = build([CAPACITY], undefined, false);

    expect(item.actions).toEqual([]);
    expect(item.description).not.toContain("Considere");
  });
});

describe("congregações sem inscritos", () => {
  it("nomeia a única", () => {
    expect(build([buildWithoutPassengers(["Cidade Alta"])])[0]).toMatchObject({
      title: "Cidade Alta sem inscritos",
      description: "Nenhum passageiro cadastrado até agora.",
      actions: [{ kind: "coming-soon", label: "Enviar lembrete" }],
    });
  });

  it("lista até três e conta o resto", () => {
    expect(build([buildWithoutPassengers(["A", "B"])])[0]).toMatchObject({
      title: "2 congregações sem inscritos",
      description: "A e B.",
    });
    expect(build([buildWithoutPassengers(["A", "B", "C", "D", "E"])])[0].description).toBe("A, B, C e mais 2.");
  });
});

describe("prazo de inscrição", () => {
  it.each([
    [5, "Inscrições encerram em 5 dias"],
    [1, "Inscrições encerram amanhã"],
    [0, "Inscrições encerram hoje"],
  ])("com %i dias, escreve %s", (days, title) => {
    expect(build([buildDeadline(days, 6)])[0].title).toBe(title);
  });

  it("leva às pendentes só quando há alguma", () => {
    expect(build([buildDeadline(5, 6)])[0]).toMatchObject({
      description: "Segunda, 12/10. 6 congregações ainda não finalizaram.",
      actions: [{ kind: "link", href: routes.congregations }],
    });
    expect(build([buildDeadline(5, 0)])[0]).toMatchObject({
      description: "Segunda, 12/10. Todas as congregações já finalizaram.",
      actions: [],
    });
  });
});

describe("pagamentos", () => {
  it("aponta a de menor percentual e os pagamentos que faltam, na ordem da API", () => {
    const items = build([
      {
        type: "LOWEST_PAYMENT",
        severity: "warning",
        congregationId: "c-1",
        name: "São José",
        paidPercentage: 45,
        pendingAmount: "500.00",
      },
      { type: "PENDING_PAYMENTS", severity: "warning", count: 128, amount: "15360.00" },
    ]);

    expect(items[0]).toMatchObject({ title: "São José com 45% pago", actions: [{ href: routes.congregations }] });
    expect(items[1]).toMatchObject({ title: "128 pagamentos pendentes", actions: [{ href: routes.financial }] });
    expect(items[1].description).toMatch(/^R\$\s15\.360 sem nenhum pagamento\.$/);
  });
});
