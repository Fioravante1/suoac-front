/** Poltronas de cada fileira: duas de um lado do corredor (coluna 2) e duas do outro. */
const SEAT_COLUMNS = [0, 1, 3, 4] as const;

/** A porta do meio toma o lugar de duas poltronas, à direita da oitava fileira. */
const DOOR_ROW = 7;
const DOOR_FIRST_COLUMN = 3;
const DOOR_SEATS = 2;

export interface BusSeat {
  number: number;
  /** Fileira, a partir de 0, da frente para o fundo. */
  row: number;
  /** Coluna, de 0 a 4; a 2 é o corredor e nunca aparece. */
  column: number;
  isOccupied: boolean;
}

function isDoor(row: number, column: number): boolean {
  return row === DOOR_ROW && column >= DOOR_FIRST_COLUMN;
}

/**
 * A planta do ônibus: onde fica cada poltrona, numeradas da frente para o fundo e da esquerda para
 * a direita. Com 46 lugares são 12 fileiras; outra capacidade só muda o número de fileiras.
 */
export function buildBusSeats(capacity: number, occupiedSeats: number[]): BusSeat[] {
  const occupied = new Set(occupiedSeats);
  const rowCount = Math.ceil((capacity + DOOR_SEATS) / SEAT_COLUMNS.length);

  return Array.from({ length: rowCount }, (_, row) => SEAT_COLUMNS.map((column) => ({ row, column })))
    .flat()
    .filter(({ row, column }) => !isDoor(row, column))
    .slice(0, capacity)
    .map((position, index) => ({ ...position, number: index + 1, isOccupied: occupied.has(index + 1) }));
}
