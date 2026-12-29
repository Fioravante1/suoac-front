/** A coluna do meio, sem poltronas. */
const AISLE_COLUMN = 2;

/** Colunas na ordem da numeração, como nos ônibus rodoviários: ímpar na janela, par no corredor. */
const SEAT_COLUMNS = [0, 1, 4, 3] as const;

export interface BusSeat {
  number: number;
  /** Fileira, a partir de 0, da frente para o fundo. */
  row: number;
  /** Coluna, de 0 a 4, da esquerda para a direita; a 2 é o corredor e nunca aparece. */
  column: number;
  isOccupied: boolean;
}

/**
 * A planta do ônibus: onde fica cada poltrona, numeradas da frente para o fundo, primeiro as duas
 * da esquerda. A porta fica na frente, antes da primeira fileira. Com 46 lugares são 12 fileiras;
 * outra capacidade só muda o número de fileiras.
 */
export function buildBusSeats(capacity: number, occupiedSeats: number[]): BusSeat[] {
  const occupied = new Set(occupiedSeats);
  const rowCount = Math.ceil(capacity / SEAT_COLUMNS.length);

  return Array.from({ length: rowCount }, (_, row) => SEAT_COLUMNS.map((column) => ({ row, column })))
    .flat()
    .slice(0, capacity)
    .map((position, index) => ({ ...position, number: index + 1, isOccupied: occupied.has(index + 1) }));
}

/** O banheiro ocupa o fundo, à direita, quando a última fileira só tem poltronas à esquerda. */
export function hasRestroom(seats: readonly Pick<BusSeat, "row" | "column">[]): boolean {
  const lastRow = Math.max(...seats.map(({ row }) => row));

  return seats.length > 0 && !seats.some(({ row, column }) => row === lastRow && column > AISLE_COLUMN);
}
