import { Navigation } from "lucide-react";

import { OverviewCard } from "../overview-card";

import styles from "./bus-tracking-card.module.css";

/** O lugar do rastreamento, ainda sem função. Só no desktop: o celular e o tablet não o mostram. */
export function BusTrackingCard() {
  return (
    <div className={styles.tracking}>
      <OverviewCard title="Rastreamento dos ônibus" aside={<span className={styles.soon}>Em breve</span>}>
        <div className={styles.map} aria-hidden="true">
          <span className={styles.marker}>
            <Navigation size={18} strokeWidth={1.8} />
          </span>
        </div>
        <p className={styles.description}>Você vai acompanhar no mapa, no dia da viagem, onde está cada ônibus.</p>
      </OverviewCard>
    </div>
  );
}
