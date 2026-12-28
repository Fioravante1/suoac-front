interface SeatPosition {
  number: number;
  row: number;
  column: number;
}

type SeatStep = Readonly<{ row: number; column: number }>;

/** O que cada seta faz na planta em pé, com a frente para cima. */
const VERTICAL_STEPS: Record<string, SeatStep> = {
  ArrowUp: { row: -1, column: 0 },
  ArrowDown: { row: 1, column: 0 },
  ArrowLeft: { row: 0, column: -1 },
  ArrowRight: { row: 0, column: 1 },
};

/** E na planta deitada, com a frente à esquerda: o lado direito do ônibus fica em cima. */
const HORIZONTAL_STEPS: Record<string, SeatStep> = {
  ArrowUp: { row: 0, column: 1 },
  ArrowDown: { row: 0, column: -1 },
  ArrowLeft: { row: -1, column: 0 },
  ArrowRight: { row: 1, column: 0 },
};

export function getSeatStep(key: string, isHorizontal: boolean): SeatStep | null {
  return (isHorizontal ? HORIZONTAL_STEPS : VERTICAL_STEPS)[key] ?? null;
}

/**
 * A próxima poltrona na direção da seta, entre as que podem ser escolhidas. Fica na mesma linha
 * quando há uma nela; senão, vai à mais próxima das vizinhas, para nenhuma ficar fora do teclado.
 */
export function findNextSeat<Seat extends SeatPosition>(
  seats: readonly Seat[],
  current: SeatPosition,
  step: SeatStep,
): Seat | null {
  const candidates = seats
    .map((seat) => {
      const rows = seat.row - current.row;
      const columns = seat.column - current.column;

      return {
        seat,
        ahead: rows * step.row + columns * step.column,
        aside: Math.abs(step.row === 0 ? rows : columns),
      };
    })
    .filter(({ ahead }) => ahead > 0)
    .sort((a, b) => a.aside - b.aside || a.ahead - b.ahead);

  return candidates[0]?.seat ?? null;
}
