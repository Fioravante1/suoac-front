/** Situação do pagamento, como a API manda. Mesmos valores de `PaymentStatus`, de `event-passenger`. */
type BusPassengerPaymentStatus = "PENDING" | "PARTIAL" | "PAID" | "EXEMPT";

export interface BusPassenger {
  eventPassengerId: string;
  seatNumber: number;
  name: string;
  rg: string;
  congregationName: string;
  paymentStatus: BusPassengerPaymentStatus;
  /** Todos os dias da inscrição, na ordem do evento, e não só o dia deste ônibus. */
  eventDayIds: string[];
}

export interface BusBoardingDay {
  id: string;
  date: string;
  departureTime: string;
  returnTime: string;
}

/** O embarque de um ônibus num dia: quem está em cada poltrona, em ordem de poltrona. */
export interface BusBoarding {
  bus: { id: string; number: number; label: string | null; capacity: number };
  day: BusBoardingDay;
  passengers: BusPassenger[];
}
