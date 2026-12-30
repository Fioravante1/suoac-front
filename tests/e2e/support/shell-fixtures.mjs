/*
 * Dados do shell novo (SUC-116), compartilhados pelo servidor simulado
 * (`mock-api-server.mjs`) e pelas specs (`fixtures.ts`). Fica em `.mjs` porque o
 * servidor roda em Node puro, sem passo de compilacao.
 *
 * Todo identificador e um UUID v4 valido: o cookie `suoac-event` so aceita id de
 * evento nesse formato, e um id como `event-open` seria descartado sem aviso.
 *
 * Os dados nao imitam a producao, imitam o formato: o alvo e o comportamento do
 * frontend diante de cada resposta. Datas relativas a 2026-10-07, o "hoje" fixo
 * que as specs impoem ao relogio do navegador.
 */

export const CIRCUIT_ID = "10000000-0000-4000-8000-000000000001";
/** Circuito sem evento atual: so tem um evento ja finalizado. */
export const CIRCUIT_EMPTY_ID = "10000000-0000-4000-8000-000000000002";
/** Circuito grande, com doze congregacoes: a Visao geral nova (`overview-fixtures.mjs`). */
export const CIRCUIT_OVERVIEW_ID = "10000000-0000-4000-8000-000000000003";

export const CONG_JARDIM_ID = "20000000-0000-4000-8000-000000000001";
export const CONG_VILA_ID = "20000000-0000-4000-8000-000000000002";
/** A unica congregacao do circuito sem evento. */
export const CONG_SANTOS_ID = "20000000-0000-4000-8000-000000000003";

export const EVENT_OPEN_ID = "40000000-0000-4000-8000-000000000001";
export const EVENT_CLOSED_ID = "40000000-0000-4000-8000-000000000002";
export const EVENT_DRAFT_ID = "40000000-0000-4000-8000-000000000003";
export const EVENT_CANCELLED_ID = "40000000-0000-4000-8000-000000000004";
export const EVENT_PAST_ID = "40000000-0000-4000-8000-000000000005";
/** Evento aberto so do teste que encerra e reabre as inscricoes (a API grava o status). */
export const EVENT_E2E_CLOSE_ID = "40000000-0000-4000-8000-000000000010";
/** Evento aberto so do teste que finaliza e reabre a lista da congregacao. */
export const EVENT_E2E_FINALIZE_ID = "40000000-0000-4000-8000-000000000011";
/** Fora da lista do circuito (`CIRCUIT_EVENT_IDS`): so `session-renewal.spec.ts` o abre, pelo cookie. */
export const EVENT_E2E_RENEWAL_ID = "40000000-0000-4000-8000-000000000012";

/** O instante que as specs fixam no relogio: 12:00 em Sao Paulo, 16 dias antes do evento aberto. */
export const E2E_NOW = "2026-10-07T15:00:00Z";

/** O token de acesso identifica o papel na API simulada. */
export const TOKENS = {
  circuitCoordinator: "e2e-circuit-coord",
  circuitEmptyCoordinator: "e2e-circuit-empty",
  overviewCoordinator: "e2e-circuit-overview",
  congregationCoordinator: "e2e-cong-coord",
  congregationAssistant: "e2e-cong-assist",
  otherCongregationCoordinator: "e2e-cong-other",
  firstAccess: "e2e-first-access",
};

export const USERS = {
  circuitCoordinator: {
    id: "30000000-0000-4000-8000-000000000001",
    name: "Marcos Oliveira",
    email: "marcos.oliveira@suoac.test",
    role: "CIRCUIT_COORDINATOR",
    isActive: true,
    circuitId: CIRCUIT_ID,
    congregationId: null,
  },
  circuitEmptyCoordinator: {
    id: "30000000-0000-4000-8000-000000000002",
    name: "Marcos Oliveira",
    email: "marcos.oliveira@suoac.test",
    role: "CIRCUIT_COORDINATOR",
    isActive: true,
    circuitId: CIRCUIT_EMPTY_ID,
    congregationId: null,
  },
  overviewCoordinator: {
    id: "30000000-0000-4000-8000-000000000005",
    name: "Marcos Oliveira",
    email: "marcos.oliveira@suoac.test",
    role: "CIRCUIT_COORDINATOR",
    isActive: true,
    circuitId: CIRCUIT_OVERVIEW_ID,
    congregationId: null,
  },
  congregationCoordinator: {
    id: "30000000-0000-4000-8000-000000000003",
    name: "Ana Souza",
    email: "ana.souza@suoac.test",
    role: "CONGREGATION_COORDINATOR",
    isActive: true,
    circuitId: CIRCUIT_ID,
    congregationId: CONG_JARDIM_ID,
  },
  congregationAssistant: {
    id: "30000000-0000-4000-8000-000000000004",
    name: "Carlos Lima",
    email: "carlos.lima@suoac.test",
    role: "CONGREGATION_ASSISTANT",
    isActive: true,
    circuitId: CIRCUIT_ID,
    congregationId: CONG_JARDIM_ID,
  },
  /** Da outra congregacao: nenhum inscrito dela aparece na primeira pagina que o circuito ve. */
  otherCongregationCoordinator: {
    id: "30000000-0000-4000-8000-000000000006",
    name: "Beatriz Rocha",
    email: "beatriz.rocha@suoac.test",
    role: "CONGREGATION_COORDINATOR",
    isActive: true,
    circuitId: CIRCUIT_ID,
    congregationId: CONG_VILA_ID,
  },
  /** Entra com a senha provisoria e precisa troca-la antes de qualquer outra tela. */
  firstAccess: {
    id: "30000000-0000-4000-8000-000000000007",
    name: "Daniel Costa",
    email: "daniel.costa@suoac.test",
    role: "CONGREGATION_ASSISTANT",
    isActive: true,
    circuitId: CIRCUIT_ID,
    congregationId: CONG_VILA_ID,
    mustChangePassword: true,
  },
};

const AUDIT_DATES = { createdAt: "2026-06-01T12:00:00.000Z", updatedAt: "2026-06-01T12:00:00.000Z" };

export const CIRCUITS = {
  [CIRCUIT_ID]: {
    id: CIRCUIT_ID,
    name: "SP-17",
    city: "Campinas",
    state: "SP",
    congregationCount: 2,
    assistants: [{ id: "30000000-0000-4000-8000-000000000009", name: "Paulo Santos" }],
  },
  [CIRCUIT_EMPTY_ID]: {
    id: CIRCUIT_EMPTY_ID,
    name: "SP-18",
    city: "Santos",
    state: "SP",
    congregationCount: 1,
    assistants: [],
  },
  [CIRCUIT_OVERVIEW_ID]: {
    id: CIRCUIT_OVERVIEW_ID,
    name: "SP-19",
    city: "Campinas",
    state: "SP",
    congregationCount: 12,
    assistants: [],
  },
};

export const CIRCUIT_SUMMARIES = {
  [CIRCUIT_ID]: { activeCongregationCount: 2, activeCoordinatorCount: 2, pendingInvitationCount: 1 },
  [CIRCUIT_EMPTY_ID]: { activeCongregationCount: 1, activeCoordinatorCount: 1, pendingInvitationCount: 0 },
  [CIRCUIT_OVERVIEW_ID]: { activeCongregationCount: 12, activeCoordinatorCount: 12, pendingInvitationCount: 0 },
};

const OVERVIEW_CONGREGATION_NAMES = [
  "Taquaral",
  "Barão Geraldo",
  "Ponte Preta",
  "Guanabara",
  "Sousas",
  "Proença",
  "Vila Nova",
  "Bosque",
  "São Bernardo",
  "Centro",
  "Cidade Alta",
  "Joaquim Egídio",
];

export const OVERVIEW_CONGREGATION_IDS = OVERVIEW_CONGREGATION_NAMES.map(
  (_, index) => `20000000-0000-4000-8000-${String(index + 101).padStart(12, "0")}`,
);

export const CONGREGATIONS = {
  [CONG_JARDIM_ID]: {
    id: CONG_JARDIM_ID,
    code: "31245",
    name: "Jardim Paulista",
    email: "jardim@suoac.test",
    city: "Campinas",
    circuitId: CIRCUIT_ID,
    ...AUDIT_DATES,
  },
  [CONG_VILA_ID]: {
    id: CONG_VILA_ID,
    code: "31246",
    name: "Vila Mariana",
    email: "vila@suoac.test",
    city: "Campinas",
    circuitId: CIRCUIT_ID,
    ...AUDIT_DATES,
  },
  [CONG_SANTOS_ID]: {
    id: CONG_SANTOS_ID,
    code: "41001",
    name: "Santos Centro",
    email: "santos@suoac.test",
    city: "Santos",
    circuitId: CIRCUIT_EMPTY_ID,
    ...AUDIT_DATES,
  },
  ...Object.fromEntries(
    OVERVIEW_CONGREGATION_NAMES.map((name, index) => [
      OVERVIEW_CONGREGATION_IDS[index],
      {
        id: OVERVIEW_CONGREGATION_IDS[index],
        code: String(52001 + index),
        name,
        email: `congregacao-${index + 1}@suoac.test`,
        city: "Campinas",
        circuitId: CIRCUIT_OVERVIEW_ID,
        ...AUDIT_DATES,
      },
    ]),
  ),
};

/** As congregacoes de um circuito, na ordem em que a API as devolve. */
export function listCongregations(circuitId) {
  return Object.values(CONGREGATIONS).filter((congregation) => congregation.circuitId === circuitId);
}

/** Dia do evento: data pura gravada a meia-noite UTC, como a API devolve. */
function buildDay(eventId, dayNumber, date, status = "ACTIVE") {
  return {
    id: `50000000-0000-4000-8000-${eventId.slice(-6)}${String(dayNumber).padStart(6, "0")}`,
    dayNumber,
    date: `${date}T00:00:00.000Z`,
    label: "",
    departureTime: "06:30",
    returnTime: "18:30",
    status,
    eventId,
  };
}

export function buildEvent(overrides) {
  const { id, days, ...rest } = overrides;

  return {
    id,
    title: "Congresso Regional 2026",
    type: "REGIONAL_CONVENTION",
    ticketPrice: "40.00",
    status: "OPEN",
    // O ultimo instante do dia 12 em Sao Paulo, como a API grava "ate 12/10".
    registrationDeadline: "2026-10-13T02:59:59.999Z",
    paymentDeadline: "2026-10-20T02:59:59.999Z",
    venue: "Salão de Assembleias",
    address: null,
    city: "Campinas",
    state: "SP",
    observations: null,
    allCongregations: true,
    congregationIds: [],
    publishedAt: "2026-09-01T12:00:00.000Z",
    registrationClosedAt: null,
    cancelledAt: null,
    cancelledBy: null,
    circuitId: CIRCUIT_ID,
    createdById: USERS.circuitCoordinator.id,
    ...AUDIT_DATES,
    ...rest,
    id,
    days: days.map(([dayNumber, date, status]) => buildDay(id, dayNumber, date, status)),
  };
}

const OPEN_DAYS = [
  [1, "2026-10-23"],
  [2, "2026-10-24"],
  [3, "2026-10-25"],
];

export const EVENTS = {
  [EVENT_OPEN_ID]: buildEvent({ id: EVENT_OPEN_ID, days: OPEN_DAYS }),
  [EVENT_CLOSED_ID]: buildEvent({
    id: EVENT_CLOSED_ID,
    title: "Assembleia de Circuito — Outono",
    type: "ASSEMBLY",
    status: "CLOSED",
    registrationClosedAt: "2026-10-05T12:00:00.000Z",
    days: [[1, "2026-10-18"]],
  }),
  [EVENT_DRAFT_ID]: buildEvent({
    id: EVENT_DRAFT_ID,
    title: "Assembleia Especial 2027",
    type: "ASSEMBLY",
    status: "DRAFT",
    publishedAt: null,
    registrationDeadline: "2027-03-11T02:59:59.999Z",
    paymentDeadline: "2027-03-18T02:59:59.999Z",
    days: [[1, "2027-03-20"]],
  }),
  [EVENT_CANCELLED_ID]: buildEvent({
    id: EVENT_CANCELLED_ID,
    title: "Assembleia de Inverno 2026",
    type: "ASSEMBLY",
    status: "CANCELLED",
    cancelledAt: "2026-10-02T14:00:00.000Z",
    cancelledBy: { id: USERS.circuitCoordinator.id, name: "Marcos Oliveira" },
    cancellationReason: "Interdição do salão para manutenção.",
    days: [[1, "2026-11-14", "CANCELLED"]],
  }),
  [EVENT_PAST_ID]: buildEvent({
    id: EVENT_PAST_ID,
    title: "Congresso Regional 2025",
    status: "FINISHED",
    circuitId: CIRCUIT_EMPTY_ID,
    registrationDeadline: "2025-10-11T02:59:59.999Z",
    paymentDeadline: "2025-10-14T02:59:59.999Z",
    days: [
      [1, "2025-10-17"],
      [2, "2025-10-18"],
      [3, "2025-10-19"],
    ],
  }),
  [EVENT_E2E_CLOSE_ID]: buildEvent({
    id: EVENT_E2E_CLOSE_ID,
    title: "Congresso de Primavera (encerramento)",
    days: OPEN_DAYS,
  }),
  [EVENT_E2E_FINALIZE_ID]: buildEvent({
    id: EVENT_E2E_FINALIZE_ID,
    title: "Congresso de Primavera (lista)",
    days: OPEN_DAYS,
  }),
  [EVENT_E2E_RENEWAL_ID]: buildEvent({
    id: EVENT_E2E_RENEWAL_ID,
    title: "Congresso de Primavera (renovação)",
    days: OPEN_DAYS,
  }),
};

/** Os eventos que o circuito lista, na ordem em que a API os devolve. */
export const CIRCUIT_EVENT_IDS = {
  [CIRCUIT_ID]: [
    EVENT_OPEN_ID,
    EVENT_CLOSED_ID,
    EVENT_DRAFT_ID,
    EVENT_CANCELLED_ID,
    EVENT_E2E_CLOSE_ID,
    EVENT_E2E_FINALIZE_ID,
  ],
  [CIRCUIT_EMPTY_ID]: [EVENT_PAST_ID],
};

/** Total de inscritos de qualquer evento, e quantos cabem em cada situacao de pagamento. */
export const PASSENGER_TOTALS = { total: 42, paid: 20, partial: 8, pending: 10, exempt: 4 };

const EXPECTED = "1680.00";
const RECEIVED = "1120.00";
const PENDING = "560.00";

export const FINANCIAL_TOTALS = {
  totalPassengers: PASSENGER_TOTALS.total,
  totalExpected: EXPECTED,
  totalReceived: RECEIVED,
  totalPending: PENDING,
  byStatus: {
    paid: PASSENGER_TOTALS.paid,
    partial: PASSENGER_TOTALS.partial,
    pending: PASSENGER_TOTALS.pending,
    exempt: PASSENGER_TOTALS.exempt,
  },
};

const CONGREGATION_FINANCIALS = [
  {
    congregationId: CONG_JARDIM_ID,
    congregationName: "Jardim Paulista",
    ...FINANCIAL_TOTALS,
    totalPassengers: 24,
    totalExpected: "960.00",
    totalReceived: "640.00",
    totalPending: "320.00",
    byStatus: { paid: 12, partial: 5, pending: 5, exempt: 2 },
  },
  {
    congregationId: CONG_VILA_ID,
    congregationName: "Vila Mariana",
    ...FINANCIAL_TOTALS,
    totalPassengers: 18,
    totalExpected: "720.00",
    totalReceived: "480.00",
    totalPending: "240.00",
    byStatus: { paid: 8, partial: 3, pending: 5, exempt: 2 },
  },
];

export function buildFinancialSummary(event) {
  return {
    eventId: event.id,
    eventTitle: event.title,
    ticketPrice: event.ticketPrice,
    totals: FINANCIAL_TOTALS,
    congregations: CONGREGATION_FINANCIALS,
  };
}

export function buildRefundsSummary() {
  return {
    totals: {
      affectedPassengers: 42,
      affectedCongregations: 2,
      paidPassengers: 33,
      totalReceived: "1120.00",
      totalRefunded: "720.00",
      totalPending: "400.00",
      refundedPercentage: 64,
      totalCongregations: 2,
      settledCongregations: 1,
    },
    congregations: [
      {
        congregationId: CONG_JARDIM_ID,
        congregationName: CONGREGATIONS[CONG_JARDIM_ID].name,
        totalPassengers: 24,
        paidPassengers: 19,
        totalReceived: "640.00",
        totalRefunded: "640.00",
        pendingAmount: "0.00",
        refundedPercentage: 100,
        status: "REFUNDED",
      },
      {
        congregationId: CONG_VILA_ID,
        congregationName: CONGREGATIONS[CONG_VILA_ID].name,
        totalPassengers: 18,
        paidPassengers: 14,
        totalReceived: "480.00",
        totalRefunded: "80.00",
        pendingAmount: "400.00",
        refundedPercentage: 17,
        status: "IN_PROGRESS",
      },
    ],
  };
}

function buildAllPassengers(event) {
  return Array.from({ length: PASSENGER_TOTALS.total }, (_, offset) => {
    const index = offset + 1;
    // Os 24 primeiros sao do Jardim Paulista e os 18 restantes, da Vila Mariana.
    const congregationId = index <= 24 ? CONG_JARDIM_ID : CONG_VILA_ID;

    return {
      id: `60000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
      passenger: {
        id: `61000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        name: `Passageiro ${String(index).padStart(2, "0")}`,
        rg: `00.000.${String(index).padStart(3, "0")}-0`,
        phone: null,
      },
      totalAmount: "40.00",
      paidAmount: index % 3 === 0 ? "0.00" : "40.00",
      paymentStatus: index % 3 === 0 ? "PENDING" : "PAID",
      exemptionReason: null,
      observations: null,
      eventId: event.id,
      congregationId,
      congregationName: CONGREGATIONS[congregationId].name,
      registeredById: USERS.circuitCoordinator.id,
      ...AUDIT_DATES,
      days: event.days.map((day) => ({
        id: `62000000-0000-4000-8000-${String(index).padStart(6, "0")}${String(day.dayNumber).padStart(6, "0")}`,
        eventDayId: day.id,
        dayNumber: day.dayNumber,
        date: day.date,
        label: day.label,
        checkedIn: false,
        checkedInAt: null,
      })),
    };
  });
}

/**
 * A pagina de inscritos, com nomes previsiveis para a captura nao depender de sorteio. Quem e da
 * congregacao so ve os da propria (`scopeCongregationId`), e o total da pagina e o dela, como a API.
 * `enrolled` troca os inscritos padrao pelos do evento, na Visao geral nova.
 */
export function buildPassengerPage(
  event,
  page,
  limit,
  scopeCongregationId = null,
  enrolled = buildAllPassengers(event),
) {
  const passengers = enrolled.filter(
    (passenger) => !scopeCongregationId || passenger.congregationId === scopeCongregationId,
  );
  const first = (page - 1) * limit;
  const scopeTotals = CONGREGATION_FINANCIALS.find((item) => item.congregationId === scopeCongregationId);

  return {
    data: passengers.slice(first, first + limit),
    meta: { total: passengers.length, page, limit, totalPages: Math.max(1, Math.ceil(passengers.length / limit)) },
    // Os totais financeiros so sao lidos pela variante financeira da listagem; nas demais, sobram.
    financialSummary: scopeTotals ?? FINANCIAL_TOTALS,
  };
}

/** O `GET /events/:id/dashboard`, no escopo do circuito ou, com `congregationId`, de uma congregacao. */
export function buildDashboard(event, congregationId, listStatus = "PENDING") {
  const congregation = congregationId ? CONGREGATIONS[congregationId] : null;
  const scope = congregation ? CONGREGATION_FINANCIALS.find((item) => item.congregationId === congregation.id) : null;
  const totals = scope ?? FINANCIAL_TOTALS;

  return {
    event: {
      id: event.id,
      title: event.title,
      type: event.type,
      status: event.status,
      ticketPrice: event.ticketPrice,
      registrationDeadline: event.registrationDeadline,
      paymentDeadline: event.paymentDeadline,
      venue: event.venue,
      address: event.address,
      city: event.city,
      state: event.state,
      days: event.days.map(({ id, date, label, dayNumber, status }) => ({ id, date, label, dayNumber, status })),
    },
    congregation: congregation ? { id: congregation.id, name: congregation.name, listStatus } : null,
    stats: {
      totalPassengers: totals.totalPassengers,
      totalExpected: totals.totalExpected,
      totalReceived: totals.totalReceived,
      totalPending: totals.totalPending,
    },
    paymentBreakdown: totals.byStatus,
    pendingPassengers: [
      {
        id: "60000000-0000-4000-8000-000000000003",
        passengerName: "Passageiro 03",
        totalAmount: "40.00",
        paidAmount: "0.00",
        pendingAmount: "40.00",
        paymentStatus: "PENDING",
      },
      {
        id: "60000000-0000-4000-8000-000000000006",
        passengerName: "Passageiro 06",
        totalAmount: "40.00",
        paidAmount: "10.00",
        pendingAmount: "30.00",
        paymentStatus: "PARTIAL",
      },
    ],
    totalPendingPassengers: totals.byStatus.pending + totals.byStatus.partial,
    passengersByDay: event.days.map((day) => ({
      eventDayId: day.id,
      dayNumber: day.dayNumber,
      label: day.label,
      date: day.date,
      totalPassengers: Math.round(totals.totalPassengers * (1 - (day.dayNumber - 1) * 0.1)),
    })),
    ...(congregation
      ? {}
      : {
          congregationSummaries: CONGREGATION_FINANCIALS.map((item) => ({
            id: item.congregationId,
            name: item.congregationName,
            totalPassengers: item.totalPassengers,
            totalExpected: item.totalExpected,
            totalReceived: item.totalReceived,
            paymentStatus: item.byStatus.pending > 0 ? "partial" : "paid",
          })),
        }),
  };
}

/**
 * A situacao da lista de uma congregacao num evento. `id` e `null` so na lista que ninguem tocou
 * ainda, como a API devolve o pendente sem registro; depois de finalizada ou reaberta, tem id.
 */
export function buildCongregationStatus(eventId, congregationId, status, isTouched) {
  const congregation = CONGREGATIONS[congregationId];
  const isFinalized = status === "FINALIZED";

  return {
    id: isTouched ? `70000000-0000-4000-8000-${congregationId.slice(-6)}${eventId.slice(-6)}` : null,
    status,
    congregationId,
    congregationName: congregation?.name ?? "",
    eventId,
    finalizedById: isFinalized ? USERS.congregationCoordinator.id : null,
    finalizedAt: isFinalized ? "2026-10-07T15:00:00.000Z" : null,
    createdAt: "2026-10-01T12:00:00.000Z",
  };
}
