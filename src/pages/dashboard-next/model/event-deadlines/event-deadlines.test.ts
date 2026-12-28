import { expect, it } from "vitest";

import { EVENT_STATUSES } from "@/entities/event";

import { EVENT } from "../../overview-testing";

import { getEventDeadlines } from "./event-deadlines";

it("conta os dias até cada marco, no calendário de São Paulo", () => {
  expect(getEventDeadlines(EVENT, "2026-10-07")).toEqual([
    {
      id: "registration",
      title: "Inscrições encerram",
      detail: "em 5 dias",
      date: "2026-10-12",
      tone: "attention",
    },
    { id: "payment", title: "Pagamentos até", detail: "em 8 dias", date: "2026-10-15", tone: "muted" },
    {
      id: "boarding",
      title: "Primeiro embarque",
      detail: "Sexta, saída 06:00",
      date: "2026-10-23",
      tone: "primary",
    },
  ]);
});

it("diz o que já passou, mesmo com o evento ainda aberto", () => {
  const deadlines = getEventDeadlines(EVENT, "2026-10-26");

  expect(deadlines.map(({ title }) => title)).toEqual([
    "Inscrições encerradas",
    "Pagamentos encerrados",
    "Primeiro embarque",
  ]);
  expect(deadlines.map(({ tone }) => tone)).toEqual(["muted", "muted", "muted"]);
});

it("usa a data do encerramento manual", () => {
  const event = { ...EVENT, status: EVENT_STATUSES.CLOSED, registrationClosedAt: "2026-10-05T15:00:00.000Z" };

  expect(getEventDeadlines(event, "2026-10-07")[0]).toMatchObject({
    title: "Inscrições encerradas",
    detail: "Segunda, 05/10",
    date: "2026-10-05",
  });
});

it("pula o dia cancelado no embarque, e o omite sem dia nenhum", () => {
  const [friday, ...others] = EVENT.days ?? [];
  const withoutFriday = { ...EVENT, days: [{ ...friday, status: "CANCELLED" as const }, ...others] };

  expect(getEventDeadlines(withoutFriday, "2026-10-07")[2]).toMatchObject({ date: "2026-10-24" });
  expect(getEventDeadlines({ ...EVENT, days: [] }, "2026-10-07")).toHaveLength(2);
});
