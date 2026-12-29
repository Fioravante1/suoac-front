import type { PaymentStatus } from "@/entities/event-passenger";

import { PAYMENT_TONE_CLASS } from "../payment-marker";

import styles from "./seat-tile.module.css";

type SeatTileProps = Readonly<{
  seatNumber: number;
  /** O status do pagamento, ou o papel da poltrona na troca: de onde sai (`muted`) e para onde vai. */
  tone: PaymentStatus | "muted" | "target";
  className?: string;
}>;

/** A peça com o número da poltrona: "Poltr. 14". */
export function SeatTile({ seatNumber, tone, className }: SeatTileProps) {
  return (
    <span
      className={[styles.tile, PAYMENT_TONE_CLASS, className].filter(Boolean).join(" ")}
      data-tone={tone}
      data-payment={tone}
    >
      <span className={styles.caption}>Poltr.</span>
      <span className={styles.number}>{seatNumber}</span>
    </span>
  );
}
