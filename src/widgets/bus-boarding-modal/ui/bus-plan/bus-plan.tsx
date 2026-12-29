import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

import { hasRestroom } from "@/entities/bus";

import { findNextSeat, getSeatStep, type BoardingSeat } from "../../model";
import { PAYMENT_TONE_CLASS, PaymentMarker } from "../payment-marker";

import styles from "./bus-plan.module.css";

type BusPlanProps = Readonly<{
  label: string;
  seats: readonly BoardingSeat[];
  /** Trava a planta enquanto a troca é confirmada. */
  isLocked?: boolean;
  onSelect: (seat: BoardingSeat) => void;
}>;

/**
 * A planta do ônibus com o nome em cada poltrona: em pé no celular, deitada nas outras larguras. É
 * uma parada só do Tab, e as setas andam entre as poltronas que podem ser escolhidas.
 *
 * O ônibus chega de frente ao montar. Com alguém já escolhido, como no fim de uma troca, ele aparece
 * parado: a tela rola até a poltrona, e o ônibus em movimento daria a posição errada.
 */
export function BusPlan({ label, seats, isLocked = false, onSelect }: BusPlanProps) {
  const planRef = useRef<HTMLDivElement>(null);
  const [visitedNumber, setVisitedNumber] = useState<number | null>(null);

  // Desligada ao chegar: no celular, esconder e mostrar a aba da planta repetiria a entrada.
  const [isArriving, setIsArriving] = useState(() => !seats.some((seat) => seat.isSelected));

  const selectable = seats.filter((seat) => seat.isSelectable);
  const tabStop =
    selectable.find((seat) => seat.isSelected) ??
    selectable.find((seat) => seat.number === visitedNumber) ??
    selectable[0];
  const rowCount = Math.max(0, ...seats.map((seat) => seat.row + 1));

  function handleKeyDown(event: KeyboardEvent, seat: BoardingSeat) {
    const plan = planRef.current;
    // Só o CSS sabe como a planta está: deitada, ela é mais larga do que alta.
    const isHorizontal = plan !== null && plan.offsetWidth > plan.offsetHeight;
    const step = getSeatStep(event.key, isHorizontal);

    if (!step) return;

    event.preventDefault();
    const nextSeat = findNextSeat(selectable, seat, step);

    if (!nextSeat) return;

    setVisitedNumber(nextSeat.number);
    plan?.querySelector<HTMLElement>(`[data-seat="${nextSeat.number}"]`)?.focus();
  }

  return (
    <div className={styles.stage}>
      <div
        className={styles.bus}
        style={{ "--row-count": rowCount } as CSSProperties}
        data-arriving={isArriving || undefined}
        onAnimationEnd={() => setIsArriving(false)}
      >
        <span className={styles.windshield} aria-hidden="true" />
        <span className={styles.steeringWheel} aria-hidden="true" />
        <span className={styles.front} aria-hidden="true">
          Frente
        </span>
        <span className={styles.door} aria-hidden="true">
          Porta
        </span>
        <span className={styles.frontWheels} aria-hidden="true" />
        <span className={styles.backWheels} aria-hidden="true" />

        <div ref={planRef} className={styles.seats} role="group" aria-label={label}>
          {seats.map((seat) => (
            <button
              key={seat.number}
              type="button"
              className={`${styles.seat} ${PAYMENT_TONE_CLASS}`}
              style={{ "--seat-row": seat.row + 1, "--seat-column": seat.column + 1 } as CSSProperties}
              data-seat={seat.number}
              data-kind={seat.kind}
              data-payment={seat.paymentStatus ?? undefined}
              aria-label={seat.accessibleName}
              title={seat.description}
              aria-pressed={seat.isSelectable ? seat.isSelected : undefined}
              disabled={!seat.isSelectable}
              aria-disabled={isLocked || undefined}
              tabIndex={seat.number === tabStop?.number ? 0 : -1}
              onFocus={() => setVisitedNumber(seat.number)}
              onKeyDown={(event) => handleKeyDown(event, seat)}
              onClick={isLocked ? undefined : () => onSelect(seat)}
            >
              <span className={styles.number}>
                {seat.paymentStatus && <PaymentMarker status={seat.paymentStatus} />}
                {seat.number}
              </span>
              {/* Separa o número do nome no texto do botão. O flex não desenha este espaço. */}{" "}
              <span className={styles.name}>{seat.label}</span>
            </button>
          ))}

          {hasRestroom(seats) && (
            <span className={styles.restroom} aria-hidden="true">
              Banheiro
            </span>
          )}
        </div>
      </div>
      <span className={styles.road} aria-hidden="true" />
    </div>
  );
}
