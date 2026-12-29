import type { PaymentStatus } from "@/entities/event-passenger";

import styles from "./payment-marker.module.css";

/**
 * Classe que, junto de `data-payment`, entrega as cores do status em `--payment-soft`,
 * `--payment-solid` e `--payment-text`. Poltrona, ficha e lista usam a mesma.
 */
export const PAYMENT_TONE_CLASS = styles.tone;

type PaymentMarkerProps = Readonly<{ status: PaymentStatus }>;

/**
 * O marcador do status na poltrona e na legenda. Muda de forma, e não só de cor: círculo cheio
 * (pago), meio cheio (parcial), vazio (pendente) e losango (isento).
 */
export function PaymentMarker({ status }: PaymentMarkerProps) {
  return <span className={`${styles.tone} ${styles.marker}`} data-payment={status} aria-hidden="true" />;
}
