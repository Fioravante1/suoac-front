import { buildBusSeats, type BusBoarding, type BusPassenger, type BusSeat } from "@/entities/bus";
import { PAYMENT_STATUS_LABELS, type PaymentStatus } from "@/entities/event-passenger";

import { isSamePlace, type SeatSwap } from "../boarding-state";
import { toSeatName } from "../boarding-text";

export const SEAT_KINDS = {
  /** Com passageiro, na consulta. */
  PASSENGER: "passenger",
  /** Vazia, na consulta: não abre nada. */
  FREE: "free",
  /** Vazia, na troca: pode ser escolhida. */
  AVAILABLE: "available",
  /** Com passageiro, na troca: fora do alcance. */
  BLOCKED: "blocked",
  /** De onde a pessoa sai. */
  CURRENT: "current",
  /** A escolhida, à espera da confirmação. */
  TARGET: "target",
  /** A que alguém ocupou antes da confirmação. */
  LOST: "lost",
} as const;

export type SeatKind = (typeof SEAT_KINDS)[keyof typeof SEAT_KINDS];

export interface BoardingSeat {
  number: number;
  row: number;
  column: number;
  kind: SeatKind;
  /** O que aparece na poltrona, abaixo do número. */
  label: string;
  /** O nome acessível. Contém o `label` como está na tela, para o controle por voz (WCAG 2.5.3). */
  accessibleName: string;
  /** Com o nome inteiro do passageiro, que não cabe na poltrona. */
  description: string;
  passengerId: string | null;
  /** Só na consulta: na troca, a cor passa a dizer se dá para escolher. */
  paymentStatus: PaymentStatus | null;
  isSelectable: boolean;
  isSelected: boolean;
}

type SeatContent = Omit<BoardingSeat, "number" | "row" | "column">;

/** Nome acessível e descrição da poltrona ocupada: o mesmo texto, com o nome curto e com o inteiro. */
function describePassengerSeat(number: number, { name }: BusPassenger, status: string) {
  const label = toSeatName(name);

  return {
    label,
    accessibleName: `Poltrona ${number}, ${label}, ${status}`,
    description: `Poltrona ${number}, ${name}, ${status}`,
  };
}

/** Sem nome de passageiro a abreviar, o nome acessível já diz tudo. */
function describePlainSeat(text: string) {
  return { accessibleName: text, description: text };
}

const UNPAINTED = { passengerId: null, paymentStatus: null, isSelectable: false, isSelected: false };

function describeBoardedSeat(number: number, passenger: BusPassenger, selectedId: string | null): SeatContent {
  return {
    kind: SEAT_KINDS.PASSENGER,
    ...describePassengerSeat(number, passenger, PAYMENT_STATUS_LABELS[passenger.paymentStatus]),
    passengerId: passenger.eventPassengerId,
    paymentStatus: passenger.paymentStatus,
    isSelectable: true,
    isSelected: passenger.eventPassengerId === selectedId,
  };
}

function describeSwapSeat(
  number: number,
  passenger: BusPassenger | undefined,
  busId: string,
  swap: SeatSwap,
): SeatContent {
  if (isSamePlace(swap.origin, busId, number)) {
    const text = `Poltrona ${number}, atual de ${swap.passenger.name}`;

    return { ...UNPAINTED, kind: SEAT_KINDS.CURRENT, label: "Atual", ...describePlainSeat(text) };
  }

  if (isSamePlace(swap.lostSeat, busId, number)) {
    return {
      ...UNPAINTED,
      kind: SEAT_KINDS.LOST,
      label: "Ocupada",
      ...describePlainSeat(`Poltrona ${number}, ocupada`),
    };
  }

  if (isSamePlace(swap.target, busId, number)) {
    return {
      ...UNPAINTED,
      kind: SEAT_KINDS.TARGET,
      label: "Nova",
      ...describePlainSeat(`Poltrona ${number}, nova`),
      isSelectable: true,
      isSelected: true,
    };
  }

  if (passenger) {
    return {
      ...UNPAINTED,
      kind: SEAT_KINDS.BLOCKED,
      ...describePassengerSeat(number, passenger, "ocupada"),
    };
  }

  return {
    ...UNPAINTED,
    kind: SEAT_KINDS.AVAILABLE,
    label: "Livre",
    ...describePlainSeat(`Poltrona ${number}, livre`),
    isSelectable: true,
  };
}

function describeSeat(
  { number }: BusSeat,
  passenger: BusPassenger | undefined,
  { busId, selectedId, swap }: { busId: string; selectedId: string | null; swap: SeatSwap | null },
): SeatContent {
  if (swap) return describeSwapSeat(number, passenger, busId, swap);
  if (passenger) return describeBoardedSeat(number, passenger, selectedId);

  return { ...UNPAINTED, kind: SEAT_KINDS.FREE, label: "livre", ...describePlainSeat(`Poltrona ${number}, livre`) };
}

/** A planta do ônibus com o que cada poltrona mostra, na consulta ou no meio de uma troca. */
export function buildBoardingSeats(
  { bus, passengers }: BusBoarding,
  selectedId: string | null,
  swap: SeatSwap | null,
): BoardingSeat[] {
  const passengerBySeat = new Map(passengers.map((passenger) => [passenger.seatNumber, passenger]));

  return buildBusSeats(bus.capacity, [...passengerBySeat.keys()]).map((seat) => ({
    number: seat.number,
    row: seat.row,
    column: seat.column,
    ...describeSeat(seat, passengerBySeat.get(seat.number), { busId: bus.id, selectedId, swap }),
  }));
}
