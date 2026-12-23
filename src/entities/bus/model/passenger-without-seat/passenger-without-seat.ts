/** Quem está inscrito no dia e ainda não tem poltrona. */
export interface PassengerWithoutSeat {
  eventPassengerId: string;
  name: string;
  congregationName: string;
  /** Data e hora da inscrição, que define a ordem da fila por poltrona. */
  registeredAt: string;
}
