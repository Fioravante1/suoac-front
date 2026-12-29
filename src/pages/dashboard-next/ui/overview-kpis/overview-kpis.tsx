import { eventOccupancyOptions } from "@/entities/bus";
import { useEventToday, type Event } from "@/entities/event";
import { useQuery } from "@/shared/api";
import { routes } from "@/shared/config";
import { useIsPanelDesktop } from "@/shared/lib";

import { dashboardStatsOptions, eventOverviewOptions } from "../../api";
import { getDeadlineIndicator, getOccupancyIndicator, getPassengersIndicator, getReceivedIndicator } from "../../model";
import { KpiCard } from "../kpi-card";

import styles from "./overview-kpis.module.css";

type OverviewKpisProps = Readonly<{ event: Event }>;

/**
 * Inscritos, ocupação média, recebido e prazo. No celular e no tablet cada um leva à tela do
 * assunto; no desktop as abas do evento já estão logo acima.
 */
export function OverviewKpis({ event }: OverviewKpisProps) {
  const isDesktop = useIsPanelDesktop();
  const today = useEventToday();
  const stats = useQuery(dashboardStatsOptions(event.id));
  const overview = useQuery(eventOverviewOptions(event.id));
  const occupancy = useQuery({ ...eventOccupancyOptions(event.id), throwOnError: false });

  function linkTo(href: string): string | undefined {
    return isDesktop ? undefined : href;
  }

  function retryStats() {
    void stats.refetch();
  }

  return (
    <section className={styles.kpis} aria-label="Indicadores do evento">
      <KpiCard
        label="Passageiros inscritos"
        indicator={stats.data && getPassengersIndicator(stats.data, overview.data?.congregations)}
        hasFailed={stats.isError}
        onRetry={retryStats}
        href={linkTo(routes.eventEnrollments(event.id))}
      />
      <KpiCard
        label="Ocupação média"
        indicator={occupancy.data && getOccupancyIndicator(occupancy.data)}
        hasFailed={occupancy.isError}
        onRetry={() => void occupancy.refetch()}
        href={linkTo(routes.buses)}
      />
      <KpiCard
        label="Recebido"
        indicator={stats.data && getReceivedIndicator(stats.data)}
        hasFailed={stats.isError}
        onRetry={retryStats}
        href={linkTo(routes.financial)}
      />
      <KpiCard
        label="Inscrições encerram"
        indicator={getDeadlineIndicator(event, today)}
        href={linkTo(routes.congregations)}
      />
    </section>
  );
}
