import { useId } from "react";
import { X } from "lucide-react";

import type { BusPassenger } from "@/entities/bus";
import { PAYMENT_STATUS_LABELS } from "@/entities/event-passenger";

import { isPaymentOpen } from "../../model";
import { BoardingAction } from "../boarding-action";
import { PAYMENT_TONE_CLASS } from "../payment-marker";
import { SeatTile } from "../seat-tile";

import styles from "./passenger-card.module.css";

type PassengerCardProps = Readonly<{
  passenger: BusPassenger;
  /** "Sex · Sáb · Dom". */
  tripText: string;
  /** Falso com o evento finalizado ou cancelado, quando a troca não existe. */
  canSwap: boolean;
  isDayFull: boolean;
  /** Falso fora do evento aberto, quando a API não aceita pagamento. */
  canRegisterPayment: boolean;
  isOpeningPayment: boolean;
  onSwap: () => void;
  onRegisterPayment: () => void;
  onClose: () => void;
}>;

/** A ficha de quem está na poltrona escolhida, com o que dá para fazer por ela. */
export function PassengerCard({
  passenger,
  tripText,
  canSwap,
  isDayFull,
  canRegisterPayment,
  isOpeningPayment,
  onSwap,
  onRegisterPayment,
  onClose,
}: PassengerCardProps) {
  const noteId = useId();
  const isBlockedByFullDay = canSwap && isDayFull;

  return (
    <section
      className={`${styles.card} ${PAYMENT_TONE_CLASS}`}
      data-payment={passenger.paymentStatus}
      aria-label={`Passageiro da poltrona ${passenger.seatNumber}`}
    >
      <SeatTile seatNumber={passenger.seatNumber} tone={passenger.paymentStatus} className={styles.tile} />
      <div className={styles.heading}>
        <h3 className={styles.name}>{passenger.name}</h3>
        <span className={styles.status}>{PAYMENT_STATUS_LABELS[passenger.paymentStatus]}</span>
      </div>
      <div className={styles.details}>
        <span className={styles.trip}>
          <span>{passenger.congregationName}</span>
          {tripText && <span className={styles.days}>{tripText}</span>}
        </span>
        <span className={styles.document}>RG {passenger.rg}</span>
      </div>

      <div className={styles.actions}>
        {canSwap && (
          <BoardingAction
            label="Trocar poltrona"
            onClick={onSwap}
            disabled={isDayFull}
            describedBy={isDayFull ? noteId : undefined}
            className={styles.swap}
          />
        )}
        {canRegisterPayment && isPaymentOpen(passenger.paymentStatus) && (
          <BoardingAction
            label="Registrar pagamento"
            variant="primary-on-compact"
            isBusy={isOpeningPayment}
            onClick={onRegisterPayment}
            className={styles.payment}
          />
        )}
      </div>

      <button type="button" className={styles.close} aria-label="Fechar ficha" onClick={onClose}>
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>

      {isBlockedByFullDay && (
        <p id={noteId} className={styles.note}>
          Todos os ônibus deste dia estão lotados. Para trocar, é preciso ter uma poltrona livre.
        </p>
      )}
    </section>
  );
}
