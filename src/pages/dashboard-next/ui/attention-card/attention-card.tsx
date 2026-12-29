import { useId, useRef, type RefObject } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";

import { eventOccupancyOptions, type EventDayOccupancy } from "@/entities/bus";
import type { Event } from "@/entities/event";
import { useQuery } from "@/shared/api";
import { PanelAction } from "@/shared/ui/panel-action";
import { PanelErrorState } from "@/shared/ui/panel-error-state";
import { SkeletonTableRows } from "@/shared/ui/skeleton";

import { eventOverviewOptions } from "../../api";
import { OVERVIEW_ALERT_SEVERITIES, buildAttentionItems, type AttentionAction } from "../../model";
import { OverviewCard } from "../overview-card";

import styles from "./attention-card.module.css";

type AttentionCardProps = Readonly<{
  event: Event;
  canAddBus: boolean;
  /** Sem `dayId`, o cadastro abre com todos os dias. O foco volta ao bloco: a pendência some ao salvar. */
  onAddBus: (dayId: string | undefined, returnFocusRef: RefObject<HTMLElement | null>) => void;
  onShowWithoutSeat: (day: EventDayOccupancy, returnFocusRef: RefObject<HTMLElement | null>) => void;
}>;

/** "Precisa da sua atenção": as pendências do evento, cada uma com o que dá para fazer a respeito. */
export function AttentionCard({ event, canAddBus, onAddBus, onShowWithoutSeat }: AttentionCardProps) {
  const idPrefix = useId();
  const cardRef = useRef<HTMLElement>(null);
  const { data, isError, refetch } = useQuery(eventOverviewOptions(event.id));
  const occupancy = useQuery({ ...eventOccupancyOptions(event.id), throwOnError: false });

  // Espera a primeira resposta da ocupação, boa ou ruim: sem ela, os dias sem ônibus apareceriam
  // separados e se juntariam em seguida. Uma nova tentativa depois da falha não esconde a lista.
  const hasOccupancyAnswer = !occupancy.isLoading || occupancy.errorUpdateCount > 0;
  const isReady = Boolean(data) && hasOccupancyAnswer;
  const hasFailed = isError && !data;
  const isLoading = !isReady && !hasFailed;
  const items =
    data && isReady
      ? buildAttentionItems({
          overview: data,
          occupancy: occupancy.data,
          eventDays: event.days ?? [],
          canAddBus,
        })
      : [];
  const isEmpty = isReady && items.length === 0;
  const hasCritical = items.some(({ severity }) => severity === OVERVIEW_ALERT_SEVERITIES.CRITICAL);

  // O botão some assim que a nova tentativa começa.
  function retry() {
    cardRef.current?.focus();
    void refetch();
  }

  function renderAction(action: AttentionAction, describedBy: string) {
    const common = { label: action.label, describedBy };

    switch (action.kind) {
      case "add-bus":
        return <PanelAction key={action.kind} {...common} onClick={() => onAddBus(action.dayId, cardRef)} />;
      case "show-without-seat":
        return (
          <PanelAction
            key={action.kind}
            {...common}
            variant="text"
            onClick={() => onShowWithoutSeat(action.day, cardRef)}
          />
        );
      case "link":
        return <PanelAction key={action.kind} {...common} href={action.href} />;
      case "coming-soon":
        return <PanelAction key={action.kind} {...common} />;
    }
  }

  return (
    <OverviewCard
      ref={cardRef}
      title="Precisa da sua atenção"
      aside={
        items.length > 0 && (
          <span className={styles.count} data-severity={hasCritical ? "critical" : "warning"}>
            {items.length}
          </span>
        )
      }
    >
      {isLoading && <SkeletonTableRows rows={3} />}
      {hasFailed && <PanelErrorState title="Não foi possível carregar as pendências" onRetry={retry} />}

      {isEmpty && (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <CircleCheck size={22} strokeWidth={1.9} />
          </span>
          <p className={styles.emptyTitle}>Tudo em dia</p>
          <p className={styles.emptyDescription}>
            Nenhuma pendência agora. Lotação, prazos e pagamentos que pedirem ação aparecem aqui.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <ul className={styles.list}>
          {items.map(({ id, severity, title, description, actions }) => {
            const titleId = `${idPrefix}-${id}`;

            return (
              <li key={id} className={styles.item}>
                <span className={styles.icon} data-severity={severity} aria-hidden="true">
                  <TriangleAlert size={16} strokeWidth={2} />
                </span>
                <div className={styles.text}>
                  <p id={titleId} className={styles.title}>
                    {title}
                  </p>
                  <p className={styles.description}>{description}</p>
                  {actions.length > 0 && (
                    <div className={styles.actions}>{actions.map((action) => renderAction(action, titleId))}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </OverviewCard>
  );
}
