import { Ban, CircleSlash } from "lucide-react";

import { EVENT_STATUSES, isCongregationParticipating, type Event } from "@/entities/event";

import { AssistantNotice } from "../assistant-notice";
import { CongregationKpis } from "../congregation-kpis";
import { CongregationPassengersCard } from "../congregation-passengers-card";
import { DeadlinesCard } from "../deadlines-card";
import { EventNotice } from "../event-notice";
import { TeamCard } from "../team-card";

import styles from "./congregation-overview.module.css";

type CongregationOverviewProps = Readonly<{
  event: Event;
  /** A mesma do topo do shell, também para quem cuida de mais de uma. */
  congregationId: string;
  isAssistant: boolean;
}>;

/**
 * Os blocos de quem cuida de uma congregação, só com os dados dela. Quem cuida de mais de uma pode
 * estar num evento de que a do topo não participa: a API recusaria as consultas. No cancelado, os
 * prazos e os lugares livres deixam de valer.
 */
export function CongregationOverview({ event, congregationId, isAssistant }: CongregationOverviewProps) {
  const isCancelled = event.status === EVENT_STATUSES.CANCELLED;

  if (!isCongregationParticipating(event, congregationId)) {
    return (
      <EventNotice
        icon={CircleSlash}
        title="Esta congregação não participa deste evento"
        description="Escolha outro evento no topo da página. Se ela deveria participar, fale com o circuito."
        tone="neutral"
      />
    );
  }

  return (
    <>
      {isCancelled && (
        <EventNotice
          icon={Ban}
          title="Evento cancelado"
          description="As inscrições e os pagamentos estão encerrados."
          tone="critical"
        />
      )}
      {isAssistant && !isCancelled && <AssistantNotice congregationId={congregationId} />}
      <CongregationKpis eventId={event.id} congregationId={congregationId} hasFreeSeats={!isCancelled} />

      <div className={styles.blocks}>
        <CongregationPassengersCard event={event} congregationId={congregationId} />
        <div className={styles.side}>
          {!isCancelled && <DeadlinesCard event={event} />}
          <TeamCard congregationId={congregationId} canManage={!isAssistant} />
        </div>
      </div>
    </>
  );
}
