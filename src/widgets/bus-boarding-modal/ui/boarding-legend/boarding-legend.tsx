import { PAYMENT_STATUS_LABELS } from "@/entities/event-passenger";

import { PAYMENT_LEGEND } from "../../model";
import { PaymentMarker } from "../payment-marker";

import styles from "./boarding-legend.module.css";

const SWAP_LEGEND = [
  { kind: "available", label: "Livre" },
  { kind: "current", label: "Atual" },
  { kind: "blocked", label: "Ocupada" },
] as const;

/** O que cada marcador de pagamento quer dizer. */
export function PaymentLegend() {
  return (
    <ul className={styles.legend} aria-label="Legenda do pagamento">
      {PAYMENT_LEGEND.map((status) => (
        <li key={status} className={styles.item}>
          <PaymentMarker status={status} />
          {PAYMENT_STATUS_LABELS[status]}
        </li>
      ))}
    </ul>
  );
}

/** O que cada poltrona quer dizer durante a troca. */
export function SwapLegend() {
  return (
    <ul className={styles.legend} aria-label="Legenda das poltronas">
      {SWAP_LEGEND.map(({ kind, label }) => (
        <li key={kind} className={styles.item}>
          <span className={styles.swatch} data-kind={kind} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
}
