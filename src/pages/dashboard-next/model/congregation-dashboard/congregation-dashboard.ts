import type { PaymentStatus } from "@/entities/event-passenger";

export interface CongregationDashboardDay {
  id: string;
  date: string;
  /** Inscritos da congregação no dia; `null` em evento de um dia, que a API não separa. */
  passengers: number | null;
  /** Lugares livres no circuito inteiro; `null` quando o dia não tem ônibus. */
  freeSeats: number | null;
}

/** Os números de uma congregação num evento. */
export interface CongregationDashboard {
  totalPassengers: number;
  /** Isentos não entram nos valores. */
  totalExpected: string;
  /** O que falta de quem deve. O crédito de quem pagou a mais não abate a dívida dos outros. */
  totalOutstanding: string;
  /** Pessoas com pagamento pendente ou parcial. */
  pendingPassengers: number;
  /** Só os dias que acontecem. */
  days: CongregationDashboardDay[];
}

export interface CongregationPassenger {
  id: string;
  name: string;
  /** Datas dos dias em que viaja. */
  days: { id: string; date: string }[];
  totalAmount: string;
  paidAmount: string;
  paymentStatus: PaymentStatus;
}

/** Os primeiros inscritos da congregação, por nome, e quantos são ao todo. */
export interface CongregationPassengers {
  passengers: CongregationPassenger[];
  total: number;
}
