import { useQuery } from "@/shared/api";
import { useIsPanelDesktop } from "@/shared/lib";

import { congregationDashboardOptions } from "../../api";
import {
  getCongregationPaidIndicator,
  getCongregationPassengersIndicator,
  getCongregationPendingIndicator,
  getFreeSeatsIndicator,
} from "../../model";
import { KpiCard } from "../kpi-card";

import styles from "./congregation-kpis.module.css";

type CongregationKpisProps = Readonly<{
  eventId: string;
  congregationId: string;
  /** Falso no evento cancelado, em que ninguém mais viaja. */
  hasFreeSeats: boolean;
}>;

/** Inscritos, pagamento e lugares livres. Todos vêm da mesma consulta, e falham juntos. */
export function CongregationKpis({ eventId, congregationId, hasFreeSeats }: CongregationKpisProps) {
  const isDesktop = useIsPanelDesktop();
  const { data, isError, refetch } = useQuery(congregationDashboardOptions(eventId, congregationId));
  const cards = [
    { label: "Inscritos", indicator: data && getCongregationPassengersIndicator(data) },
    { label: "Pago", indicator: data && getCongregationPaidIndicator(data) },
    { label: "Em aberto", indicator: data && getCongregationPendingIndicator(data) },
    hasFreeSeats && {
      label: isDesktop ? "Lugares livres no circuito" : "Lugares livres",
      indicator: data && getFreeSeatsIndicator(data, isDesktop),
    },
  ].filter((card) => card !== false);

  return (
    <section className={styles.kpis} data-count={cards.length} aria-label="Indicadores da congregação">
      {cards.map(({ label, indicator }) => (
        <KpiCard key={label} label={label} indicator={indicator} hasFailed={isError} onRetry={() => void refetch()} />
      ))}
    </section>
  );
}
