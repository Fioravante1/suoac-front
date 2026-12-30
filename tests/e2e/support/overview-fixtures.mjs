/*
 * Dados da Visão geral nova (SUC-154): inscritos, ônibus, poltronas, ranking e pendências.
 *
 * Tudo sai de uma lista só de inscritos por evento: a soma do ranking é o total do indicador, e quem
 * está numa poltrona aparece no embarque e na ocupação. Número solto deixaria a baseline
 * contraditória, e uma troca de poltrona não mudaria nada na tela.
 *
 * Os cálculos repetem os da API (`event-overview-alerts.util.ts`, `bus-occupancy.service.ts`).
 */
import {
  CIRCUIT_ID,
  CIRCUIT_OVERVIEW_ID,
  CONGREGATIONS,
  CONG_JARDIM_ID,
  CONG_VILA_ID,
  EVENT_CLOSED_ID,
  EVENT_E2E_CLOSE_ID,
  EVENT_E2E_FINALIZE_ID,
  EVENT_E2E_RENEWAL_ID,
  EVENT_OPEN_ID,
  OVERVIEW_CONGREGATION_IDS,
  buildDashboard,
  buildEvent,
} from "./shell-fixtures.mjs";

const BUS_CAPACITY = 46;
const TICKET_PRICE = 40;
const PARTIAL_PAYMENT = 20;
/** Os limites de alerta da API: dia perto de lotar, dia crítico e prazo de inscrição chegando. */
const OCCUPANCY_WARNING = 80;
const OCCUPANCY_CRITICAL = 95;

/** Só leitura: oito ônibus na sexta, sábado lotado com fila de espera e domingo cancelado. */
export const EVENT_OVERVIEW_ID = "40000000-0000-4000-8000-000000000020";
/** Só do teste que troca a poltrona. */
export const EVENT_SEAT_SWAP_ID = "40000000-0000-4000-8000-000000000021";
/** Só do teste em que outra pessoa ocupa a poltrona antes da confirmação. */
export const EVENT_SEAT_TAKEN_ID = "40000000-0000-4000-8000-000000000022";
/** Sem ônibus, e só do teste que os adiciona. */
export const EVENT_ADD_BUSES_ID = "40000000-0000-4000-8000-000000000023";
/** Sem ônibus, e a API sempre falha ao cadastrar: nunca muda, então também serve à baseline. */
export const EVENT_WITHOUT_BUSES_ID = "40000000-0000-4000-8000-000000000024";
/** A ocupação responde `500` até o teste restabelecê-la. */
export const EVENT_OCCUPANCY_DOWN_ID = "40000000-0000-4000-8000-000000000025";
/** Um ônibus só, no circuito das duas congregações: a Visão geral de quem cuida de uma delas. */
export const EVENT_CONGREGATION_ID = "40000000-0000-4000-8000-000000000026";

const THREE_DAYS = [
  [1, "2026-10-23"],
  [2, "2026-10-24"],
  [3, "2026-10-25"],
];
const SUNDAY_CANCELLED = [THREE_DAYS[0], THREE_DAYS[1], [3, "2026-10-25", "CANCELLED"]];

/**
 * `attendance` diz quais inscritos vão em cada dia (do índice inicial ao final, exclusivo) e `buses`,
 * quantos passageiros há em cada ônibus do dia. Quem sobra fica sem poltrona.
 */
const WITH_BUSES = {
  attendance: { 1: [0, 312], 2: [24, 318], 3: [60, 318] },
  buses: { 1: [46, 46, 46, 46, 40, 38, 30, 20], 2: [46, 46, 46, 46, 46, 46] },
};
const WITHOUT_BUSES = { attendance: WITH_BUSES.attendance, buses: {} };

/** Os 42 inscritos das duas congregações, com um ônibus por dia. */
const TWO_CONGREGATIONS = {
  attendance: { 1: [0, 42], 2: [4, 42], 3: [8, 42] },
  buses: { 1: [42], 2: [38], 3: [34] },
};

const SCENARIOS = {
  [EVENT_OVERVIEW_ID]: WITH_BUSES,
  [EVENT_SEAT_SWAP_ID]: WITH_BUSES,
  [EVENT_SEAT_TAKEN_ID]: WITH_BUSES,
  [EVENT_OCCUPANCY_DOWN_ID]: WITH_BUSES,
  [EVENT_ADD_BUSES_ID]: WITHOUT_BUSES,
  [EVENT_WITHOUT_BUSES_ID]: WITHOUT_BUSES,
  [EVENT_CONGREGATION_ID]: TWO_CONGREGATIONS,
  // Os eventos do shell: o Início deles também é a Visão geral nova.
  [EVENT_OPEN_ID]: TWO_CONGREGATIONS,
  [EVENT_CLOSED_ID]: TWO_CONGREGATIONS,
  [EVENT_E2E_CLOSE_ID]: TWO_CONGREGATIONS,
  [EVENT_E2E_FINALIZE_ID]: TWO_CONGREGATIONS,
  [EVENT_E2E_RENEWAL_ID]: TWO_CONGREGATIONS,
};

function buildCircuitEvent(id, title, days) {
  return buildEvent({ id, title, days, circuitId: CIRCUIT_OVERVIEW_ID });
}

export const OVERVIEW_EVENTS = {
  [EVENT_OVERVIEW_ID]: buildCircuitEvent(EVENT_OVERVIEW_ID, "Congresso Regional 2026", SUNDAY_CANCELLED),
  [EVENT_SEAT_SWAP_ID]: buildCircuitEvent(EVENT_SEAT_SWAP_ID, "Congresso (troca de poltrona)", SUNDAY_CANCELLED),
  [EVENT_SEAT_TAKEN_ID]: buildCircuitEvent(EVENT_SEAT_TAKEN_ID, "Congresso (poltrona ocupada)", SUNDAY_CANCELLED),
  [EVENT_ADD_BUSES_ID]: buildCircuitEvent(EVENT_ADD_BUSES_ID, "Congresso (novos ônibus)", THREE_DAYS),
  [EVENT_WITHOUT_BUSES_ID]: buildCircuitEvent(EVENT_WITHOUT_BUSES_ID, "Congresso de Outubro 2026", THREE_DAYS),
  [EVENT_OCCUPANCY_DOWN_ID]: buildCircuitEvent(
    EVENT_OCCUPANCY_DOWN_ID,
    "Congresso (ocupação fora do ar)",
    SUNDAY_CANCELLED,
  ),
  [EVENT_CONGREGATION_ID]: buildEvent({
    id: EVENT_CONGREGATION_ID,
    title: "Congresso de Outubro 2026",
    days: THREE_DAYS,
  }),
};

/** Quantos se inscreveram por congregação e quantos, em cada dez, pagaram tudo. */
const ENROLLMENTS = {
  [CIRCUIT_ID]: [
    { congregationId: CONG_JARDIM_ID, size: 24, paidInTen: 5, isFinalized: false },
    { congregationId: CONG_VILA_ID, size: 18, paidInTen: 7, isFinalized: true },
  ],
  [CIRCUIT_OVERVIEW_ID]: [
    { size: 42, paidInTen: 10, isFinalized: true },
    { size: 38, paidInTen: 9, isFinalized: true },
    { size: 36, paidInTen: 8, isFinalized: false },
    { size: 34, paidInTen: 8, isFinalized: true },
    { size: 32, paidInTen: 7, isFinalized: false },
    { size: 30, paidInTen: 6, isFinalized: true },
    { size: 28, paidInTen: 6, isFinalized: false },
    { size: 26, paidInTen: 5, isFinalized: false },
    { size: 22, paidInTen: 4, isFinalized: true },
    { size: 18, paidInTen: 3, isFinalized: false },
    { size: 12, paidInTen: 1, isFinalized: false },
    { size: 0, paidInTen: 0, isFinalized: false },
  ].map((enrollment, index) => ({ ...enrollment, congregationId: OVERVIEW_CONGREGATION_IDS[index] })),
};

// 29 e 23 não têm divisor comum: as combinações só se repetem depois de 667 pessoas.
const FIRST_NAMES =
  "Adriana Bruno Camila Daniel Elisa Fábio Gabriela Heitor Isabel João Karina Lucas Mariana Nelson Olívia Paulo Renata Sérgio Tânia Ulisses Vera Wagner Yara André Beatriz César Débora Eduardo Helena".split(
    " ",
  );
const LAST_NAMES =
  "Almeida Barbosa Cardoso Dias Esteves Ferreira Gomes Henrique Lima Martins Nogueira Oliveira Pereira Queiroz Ribeiro Santos Teixeira Uchoa Vieira Xavier Zanetti Moraes Rocha".split(
    " ",
  );

function pickPaymentStatus(position, paidInTen) {
  if (position % 17 === 16) return "EXEMPT";

  // Espalha as situações pela lista, em vez de deixar os devedores juntos no fim.
  const slot = (position * 7) % 10;

  if (slot < paidInTen) return "PAID";

  return slot === paidInTen ? "PARTIAL" : "PENDING";
}

const PAID_AMOUNTS = { PAID: TICKET_PRICE, PARTIAL: PARTIAL_PAYMENT, PENDING: 0, EXEMPT: 0 };

function toMoney(amount) {
  return amount.toFixed(2);
}

/** Os inscritos do evento, congregação por congregação. Vazio nos eventos sem Visão geral, como o rascunho. */
export function buildRoster(event) {
  const scenario = SCENARIOS[event.id];

  if (!scenario) return [];

  return ENROLLMENTS[event.circuitId]
    .flatMap(({ congregationId, size, paidInTen }) =>
      Array.from({ length: size }, (_, position) => ({
        congregationId,
        paymentStatus: pickPaymentStatus(position, paidInTen),
      })),
    )
    .map(({ congregationId, paymentStatus }, index) => ({
      id: `63000000-0000-4000-8000-${event.id.slice(-4)}${String(index + 1).padStart(8, "0")}`,
      name: `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[index % LAST_NAMES.length]}`,
      rg: `12.345.${String(index).padStart(3, "0")}-${index % 10}`,
      congregation: { id: congregationId, name: CONGREGATIONS[congregationId].name },
      paymentStatus,
      totalAmount: paymentStatus === "EXEMPT" ? 0 : TICKET_PRICE,
      paidAmount: PAID_AMOUNTS[paymentStatus],
      // Uma inscrição por minuto, a partir das 9h de 1º de setembro em São Paulo.
      registeredAt: new Date(Date.UTC(2026, 8, 1, 12, index)).toISOString(),
      eventDayIds: event.days
        .filter(({ dayNumber }) => {
          const [first, end] = scenario.attendance[dayNumber];

          return index >= first && index < end;
        })
        .map(({ id }) => id),
    }));
}

function buildBus(event, day, number, label) {
  return {
    id: `80000000-0000-4000-8000-${event.id.slice(-4)}${String(day.dayNumber).padStart(2, "0")}${String(number).padStart(6, "0")}`,
    eventDayId: day.id,
    number,
    label,
    capacity: BUS_CAPACITY,
    /** Número da poltrona para o inscrito que está nela. */
    seats: new Map(),
  };
}

function findDayPassengers(roster, dayId) {
  return roster.filter(({ eventDayIds }) => eventDayIds.includes(dayId));
}

/**
 * Inscritos e ônibus do evento no estado inicial. O servidor guarda um por evento, e a troca de
 * poltrona e o cadastro de ônibus escrevem nele.
 */
export function buildFleet(event) {
  const roster = buildRoster(event);
  const busesByDay = SCENARIOS[event.id]?.buses ?? {};

  const buses = event.days.flatMap((day) => {
    const waiting = findDayPassengers(roster, day.id);

    return (busesByDay[day.dayNumber] ?? []).map((passengerCount, index) => {
      // Alguns sem empresa: a tela guarda a linha para os textos ficarem alinhados.
      const bus = buildBus(event, day, index + 1, index % 4 === 3 ? null : "Viação Cometa");
      waiting.splice(0, passengerCount).forEach((passenger, seat) => bus.seats.set(seat + 1, passenger));

      return bus;
    });
  });

  return { roster, buses };
}

function findDayBuses(fleet, dayId) {
  return fleet.buses.filter(({ eventDayId }) => eventDayId === dayId);
}

function findWithoutSeat(fleet, dayId) {
  const seated = new Set(findDayBuses(fleet, dayId).flatMap(({ seats }) => [...seats.values()].map(({ id }) => id)));

  return findDayPassengers(fleet.roster, dayId).filter(({ id }) => !seated.has(id));
}

/** Cadastra os ônibus nos dias pedidos e dá poltrona a quem esperava, como a API. */
export function addBuses(fleet, event, { eventDayIds, quantity, label }) {
  return event.days
    .filter(({ id }) => eventDayIds.includes(id))
    .flatMap((day) => {
      const waiting = findWithoutSeat(fleet, day.id);
      const lastNumber = findDayBuses(fleet, day.id).length;
      const created = Array.from({ length: quantity }, (_, index) =>
        buildBus(event, day, lastNumber + index + 1, label ?? null),
      );

      created.forEach((bus) => {
        waiting.splice(0, BUS_CAPACITY).forEach((passenger, seat) => bus.seats.set(seat + 1, passenger));
      });
      fleet.buses.push(...created);

      return created.map(({ id, eventDayId, number, capacity, label: busLabel }) => ({
        id,
        eventDayId,
        number,
        capacity,
        label: busLabel,
      }));
    });
}

function findSeat(fleet, passengerId, dayId) {
  return findDayBuses(fleet, dayId)
    .flatMap((bus) => [...bus.seats].map(([seatNumber, passenger]) => ({ bus, seatNumber, passenger })))
    .find(({ passenger }) => passenger.id === passengerId);
}

/** Muda o inscrito de lugar no dia. `null` com a poltrona ocupada, sem mexer em ninguém. */
export function moveSeat(fleet, { passengerId, dayId, busId, seatNumber }) {
  const origin = findSeat(fleet, passengerId, dayId);
  const target = findDayBuses(fleet, dayId).find(({ id }) => id === busId);

  if (!origin || !target || target.seats.has(seatNumber)) return null;

  origin.bus.seats.delete(origin.seatNumber);
  target.seats.set(seatNumber, origin.passenger);

  return { eventPassengerId: passengerId, eventDayId: dayId, busId, busNumber: target.number, seatNumber };
}

/** Outra pessoa, de outro ônibus do dia, chega antes à poltrona. */
export function occupySeat(fleet, { dayId, busId, seatNumber }) {
  const rival = findDayBuses(fleet, dayId).find(({ id, seats }) => id !== busId && seats.size > 0);
  const [passenger] = rival.seats.values();

  moveSeat(fleet, { passengerId: passenger.id, dayId, busId, seatNumber });
}

/** `GET /events/:id/occupancy`. No dia cancelado, todos contam como sem poltrona. */
export function buildOccupancy(event, fleet) {
  return {
    days: event.days.map((day) => {
      const buses = findDayBuses(fleet, day.id);
      const capacity = buses.length * BUS_CAPACITY;
      const occupied = buses.reduce((total, { seats }) => total + seats.size, 0);

      return {
        eventDayId: day.id,
        date: day.date,
        label: day.label,
        status: day.status,
        departureTime: day.departureTime,
        returnTime: day.returnTime,
        passengers: findDayPassengers(fleet.roster, day.id).length,
        capacity,
        occupied,
        free: capacity - occupied,
        withoutSeat: findWithoutSeat(fleet, day.id).length,
        buses: buses.map(({ id, number, label, seats }) => ({
          id,
          number,
          label,
          capacity: BUS_CAPACITY,
          occupiedSeats: [...seats.keys()].sort((a, b) => a - b),
        })),
      };
    }),
  };
}

/** `GET /buses/:id/passengers`, em ordem de poltrona. */
export function buildBusPassengers(event, bus) {
  const day = event.days.find(({ id }) => id === bus.eventDayId);

  return {
    bus: { id: bus.id, number: bus.number, label: bus.label, capacity: bus.capacity },
    day: {
      eventDayId: day.id,
      date: day.date,
      label: day.label,
      departureTime: day.departureTime,
      returnTime: day.returnTime,
    },
    passengers: [...bus.seats]
      .sort(([seatA], [seatB]) => seatA - seatB)
      .map(([seatNumber, { id, name, rg, congregation, paymentStatus, eventDayIds }]) => ({
        eventPassengerId: id,
        seatNumber,
        name,
        rg,
        congregation,
        paymentStatus,
        eventDayIds,
      })),
  };
}

/** `GET /events/:id/days/:dayId/passengers-without-seat`, da inscrição mais antiga para a mais nova. */
export function listPassengersWithoutSeat(fleet, dayId) {
  return findWithoutSeat(fleet, dayId).map(({ id, name, congregation, registeredAt }) => ({
    eventPassengerId: id,
    name,
    congregation,
    registeredAt,
  }));
}

function sumPayments(passengers) {
  const countBy = (status) => passengers.filter(({ paymentStatus }) => paymentStatus === status).length;
  const expected = passengers.reduce((total, { totalAmount }) => total + totalAmount, 0);
  const received = passengers.reduce((total, { paidAmount }) => total + paidAmount, 0);

  return {
    expected,
    received,
    byStatus: {
      paid: countBy("PAID"),
      partial: countBy("PARTIAL"),
      pending: countBy("PENDING"),
      exempt: countBy("EXEMPT"),
    },
  };
}

/** 100% só com tudo pago, e nunca 0% depois do primeiro pagamento. */
function calculatePaidPercentage(received, expected) {
  if (expected === 0) return null;
  if (received === 0) return 0;
  if (received >= expected) return 100;

  return Math.min(99, Math.max(1, Math.round((received * 100) / expected)));
}

/** A situação da lista de cada congregação, para o ranking e para a rota das listas concordarem. */
export function isListFinalized(circuitId, congregationId) {
  return ENROLLMENTS[circuitId].some((item) => item.congregationId === congregationId && item.isFinalized);
}

function buildRanking(event, fleet) {
  return ENROLLMENTS[event.circuitId]
    .map(({ congregationId, isFinalized }) => {
      const passengers = fleet.roster.filter(({ congregation }) => congregation.id === congregationId);
      const { expected, received } = sumPayments(passengers);

      return {
        congregationId,
        name: CONGREGATIONS[congregationId].name,
        passengers: passengers.length,
        totalExpected: toMoney(expected),
        totalReceived: toMoney(received),
        paidPercentage: calculatePaidPercentage(received, expected),
        listStatus: isFinalized ? "FINALIZED" : "PENDING",
      };
    })
    .sort((a, b) => (b.paidPercentage ?? -1) - (a.paidPercentage ?? -1) || a.name.localeCompare(b.name, "pt-BR"));
}

function buildDayAlerts(days) {
  const withoutSeat = days
    .filter((day) => day.withoutSeat > 0)
    .map((day) => ({
      type: "PASSENGERS_WITHOUT_SEAT",
      severity: "critical",
      eventDayId: day.eventDayId,
      dayLabel: day.label,
      withoutSeat: day.withoutSeat,
    }));
  const nearCapacity = days
    .filter((day) => day.capacity > 0)
    .map((day) => ({ day, percentage: Math.floor((day.occupied * 100) / day.capacity) }))
    .filter(({ percentage }) => percentage >= OCCUPANCY_WARNING)
    .map(({ day, percentage }) => ({
      type: "DAY_CAPACITY",
      severity: percentage >= OCCUPANCY_CRITICAL ? "critical" : "warning",
      eventDayId: day.eventDayId,
      dayLabel: day.label,
      occupied: day.occupied,
      capacity: day.capacity,
      free: day.free,
      percentage,
    }));

  return [...withoutSeat, ...nearCapacity];
}

/** `GET /events/:id/overview`: o ranking de pagamento e as pendências, na ordem da API. */
export function buildOverview(event, fleet) {
  if (fleet.roster.length === 0) return { congregations: [], alerts: [] };

  const congregations = buildRanking(event, fleet);
  const activeDays = buildOccupancy(event, fleet).days.filter(({ status }) => status === "ACTIVE");
  const empty = congregations.filter(({ passengers }) => passengers === 0);
  const lowest = congregations.filter(({ paidPercentage }) => paidPercentage !== null && paidPercentage < 100).at(-1);
  const pending = fleet.roster.filter(({ paymentStatus }) => paymentStatus === "PENDING");

  return {
    congregations,
    alerts: [
      ...buildDayAlerts(activeDays),
      ...(empty.length > 0
        ? [
            {
              type: "CONGREGATION_WITHOUT_PASSENGERS",
              severity: "warning",
              count: empty.length,
              congregations: empty.map(({ congregationId, name }) => ({ congregationId, name })),
            },
          ]
        : []),
      ...(event.status === "OPEN"
        ? [
            {
              type: "REGISTRATION_DEADLINE",
              severity: "warning",
              registrationDeadline: event.registrationDeadline,
              // De 07/10, o "hoje" fixo das specs, a 12/10.
              daysRemaining: 5,
              pendingListsCount: congregations.filter(({ listStatus }) => listStatus === "PENDING").length,
            },
          ]
        : []),
      {
        type: "LOWEST_PAYMENT",
        severity: "warning",
        congregationId: lowest.congregationId,
        name: lowest.name,
        paidPercentage: lowest.paidPercentage,
        pendingAmount: toMoney(Number(lowest.totalExpected) - Number(lowest.totalReceived)),
      },
      {
        type: "PENDING_PAYMENTS",
        severity: "warning",
        count: pending.length,
        amount: toMoney(pending.reduce((total, { totalAmount }) => total + totalAmount, 0)),
      },
    ],
  };
}

/** O `GET /events/:id/dashboard` com os números dos inscritos e os lugares livres de cada dia. */
export function buildOverviewDashboard(event, fleet, congregationId, listStatus) {
  const base = buildDashboard(event, congregationId, listStatus);

  if (fleet.roster.length === 0) return base;

  const passengers = fleet.roster.filter(({ congregation }) => !congregationId || congregation.id === congregationId);
  const { expected, received, byStatus } = sumPayments(passengers);
  const occupancyDays = buildOccupancy(event, fleet).days;

  return {
    ...base,
    event: {
      ...base.event,
      days: base.event.days.map((day, index) => ({
        ...day,
        freeSeats: occupancyDays[index].capacity > 0 ? occupancyDays[index].free : null,
      })),
    },
    stats: {
      totalPassengers: passengers.length,
      totalExpected: toMoney(expected),
      totalReceived: toMoney(received),
      totalPending: toMoney(expected - received),
    },
    paymentBreakdown: byStatus,
    totalPendingPassengers: byStatus.pending + byStatus.partial,
    totalOutstanding: toMoney(expected - received),
    passengersByDay: base.passengersByDay.map((day) => ({
      ...day,
      totalPassengers: findDayPassengers(passengers, day.eventDayId).length,
    })),
  };
}

/** Os inscritos no formato de `GET /events/:id/passengers`. */
export function toEventPassengers(event, roster) {
  return roster.map((passenger) => ({
    id: passenger.id,
    passenger: { id: passenger.id, name: passenger.name, rg: passenger.rg, phone: null },
    totalAmount: toMoney(passenger.totalAmount),
    paidAmount: toMoney(passenger.paidAmount),
    paymentStatus: passenger.paymentStatus,
    exemptionReason: null,
    observations: null,
    eventId: event.id,
    congregationId: passenger.congregation.id,
    congregationName: passenger.congregation.name,
    registeredById: event.createdById,
    createdAt: passenger.registeredAt,
    updatedAt: passenger.registeredAt,
    days: event.days
      .filter(({ id }) => passenger.eventDayIds.includes(id))
      .map((day) => ({
        id: `${passenger.id.slice(0, 24)}${String(day.dayNumber).padStart(4, "0")}${passenger.id.slice(-8)}`,
        eventDayId: day.id,
        dayNumber: day.dayNumber,
        date: day.date,
        label: day.label,
        checkedIn: false,
        checkedInAt: null,
      })),
  }));
}
