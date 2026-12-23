import { TriangleAlert } from "lucide-react";

import type { SeatSwap } from "../../model";

import styles from "./swap-notice.module.css";

type SwapNoticeProps = Readonly<{
  passengerName: string;
  seatNumber: number;
  lostSeat: NonNullable<SeatSwap["lostSeat"]>;
}>;

/** Alguém ocupou a poltrona escolhida antes da confirmação: nada mudou, e dá para escolher outra. */
export function SwapNotice({ passengerName, seatNumber, lostSeat }: SwapNoticeProps) {
  return (
    <div className={styles.notice} role="alert">
      <TriangleAlert size={22} strokeWidth={1.9} aria-hidden="true" className={styles.icon} />
      <div className={styles.text}>
        <p className={styles.title}>A poltrona {lostSeat.seatNumber} acabou de ser ocupada</p>
        <p className={styles.description}>
          {passengerName} continua na poltrona {seatNumber}. Escolha outra poltrona livre.
        </p>
      </div>
    </div>
  );
}
