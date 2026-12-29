import { ArrowRight } from "lucide-react";

import { getRouteText, type SeatPlace } from "../../model";
import { BoardingAction } from "../boarding-action";
import { SeatTile } from "../seat-tile";

import styles from "./swap-confirmation.module.css";

type SwapConfirmationProps = Readonly<{
  origin: SeatPlace;
  target: SeatPlace;
  date: string;
  isSaving: boolean;
  onChooseAnother: () => void;
  onConfirm: () => void;
}>;

/** De onde para onde a pessoa vai, e só naquele dia, antes de a troca valer. */
export function SwapConfirmation({
  origin,
  target,
  date,
  isSaving,
  onChooseAnother,
  onConfirm,
}: SwapConfirmationProps) {
  return (
    <section className={styles.confirmation} aria-label="Confirmar a troca">
      <div className={styles.seats} aria-hidden="true">
        <SeatTile seatNumber={origin.seatNumber} tone="muted" />
        <ArrowRight size={18} strokeWidth={2} className={styles.arrow} />
        <SeatTile seatNumber={target.seatNumber} tone="target" />
      </div>
      <div className={styles.text} role="status">
        <p className={styles.title}>
          <span className={styles.from}>Poltrona {origin.seatNumber} → </span>Poltrona {target.seatNumber}
        </p>
        <p className={styles.route}>
          {getRouteText({ fromBusNumber: origin.busNumber, toBusNumber: target.busNumber, date })}
        </p>
      </div>
      <div className={styles.actions}>
        <BoardingAction label="Escolher outra" disabled={isSaving} onClick={onChooseAnother} />
        <BoardingAction label="Confirmar troca" variant="primary" isBusy={isSaving} onClick={onConfirm} />
      </div>
    </section>
  );
}
