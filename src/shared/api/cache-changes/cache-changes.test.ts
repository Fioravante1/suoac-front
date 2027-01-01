import { QueryClient, type QueryKey } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";

import { queryKeys } from "../query-client";

import {
  invalidateBusesAdded,
  invalidateCongregationCreatedOrDeleted,
  invalidateCongregationListStatusChanged,
  invalidateCongregationTeamChanged,
  invalidateCongregationUpdated,
  invalidateEnrollmentChanged,
  invalidateEventChanged,
  invalidateEventStatusChanged,
  invalidatePassengerCreatedOrDeleted,
  invalidatePassengerUpdated,
  invalidatePaymentChanged,
  invalidateRefundChanged,
  invalidateSeatMoved,
} from "./cache-changes";

/** Uma consulta de cada tipo que as telas guardam. */
const QUERIES = {
  selection: queryKeys.events.selected("c1"),
  event: queryKeys.events.detail("e1"),
  otherEvent: queryKeys.events.detail("e2"),
  eventDays: queryKeys.eventDays.list("e1"),
  eventPassengers: queryKeys.eventPassengers.list("e1", 1),
  passengers: queryKeys.passengers.list("g1", 1, ""),
  payments: queryKeys.payments.list("ep1"),
  otherPayments: queryKeys.payments.list("ep2"),
  refunds: queryKeys.refunds.summary("e1"),
  buses: queryKeys.buses.occupancy("e1"),
  dashboard: queryKeys.dashboard.stats("e1"),
  financialSummary: queryKeys.financialSummary.byEvent("e1"),
  congregations: queryKeys.congregations.select("c1"),
  listStatus: queryKeys.congregations.eventStatus("e1", "g1"),
  listStatuses: queryKeys.congregations.eventStatuses("e1"),
  team: queryKeys.congregationTeam.detail("g1"),
} satisfies Record<string, QueryKey>;

type QueryName = keyof typeof QUERIES;

const NAMES = Object.keys(QUERIES) as QueryName[];

describe("invalidação por mudança de negócio", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    NAMES.forEach((name) => queryClient.setQueryData(QUERIES[name], {}));
  });

  function staleQueries(): QueryName[] {
    return NAMES.filter((name) => queryClient.getQueryState(QUERIES[name])?.isInvalidated);
  }

  const cases: [string, (client: QueryClient) => unknown, QueryName[]][] = [
    [
      "inscrição",
      (client) => invalidateEnrollmentChanged(client, "e1"),
      ["event", "eventPassengers", "passengers", "buses", "dashboard", "financialSummary"],
    ],
    [
      "pagamento",
      (client) => invalidatePaymentChanged(client, { eventId: "e1", eventPassengerId: "ep1" }),
      ["event", "eventPassengers", "payments", "buses", "dashboard", "financialSummary"],
    ],
    ["devolução", invalidateRefundChanged, ["refunds", "dashboard"]],
    ["ônibus cadastrado", invalidateBusesAdded, ["eventPassengers", "buses", "dashboard"]],
    [
      "poltrona trocada",
      (client) => invalidateSeatMoved(client, { moved: true }),
      ["eventPassengers", "buses", "dashboard"],
    ],
    ["troca de poltrona recusada", (client) => invalidateSeatMoved(client, { moved: false }), ["buses"]],
    ["status do evento", invalidateEventStatusChanged, ["event", "otherEvent", "dashboard"]],
    [
      "evento alterado",
      (client) => invalidateEventChanged(client),
      [
        "event",
        "otherEvent",
        "eventDays",
        "buses",
        "dashboard",
        "financialSummary",
        "congregations",
        "listStatus",
        "listStatuses",
      ],
    ],
    [
      "evento excluído, com a seleção",
      (client) => invalidateEventChanged(client, { deleted: true }),
      [
        "selection",
        "event",
        "otherEvent",
        "eventDays",
        "buses",
        "dashboard",
        "financialSummary",
        "congregations",
        "listStatus",
        "listStatuses",
      ],
    ],
    [
      "lista da congregação",
      (client) => invalidateCongregationListStatusChanged(client, { eventId: "e1", congregationId: "g1" }),
      ["event", "otherEvent", "dashboard", "listStatus", "listStatuses"],
    ],
    [
      "congregação cadastrada ou excluída",
      invalidateCongregationCreatedOrDeleted,
      ["dashboard", "congregations", "listStatus", "listStatuses"],
    ],
    [
      "congregação editada",
      invalidateCongregationUpdated,
      ["buses", "dashboard", "congregations", "listStatus", "listStatuses"],
    ],
    ["passageiro cadastrado ou excluído", invalidatePassengerCreatedOrDeleted, ["passengers"]],
    ["passageiro editado", invalidatePassengerUpdated, ["passengers", "buses", "dashboard"]],
    ["equipe", invalidateCongregationTeamChanged, ["team"]],
  ];

  it.each(cases)("%s atualiza o que a mostra, e só isso", (_, invalidate, expected) => {
    void invalidate(queryClient);

    expect(staleQueries()).toEqual(expected);
  });
});
