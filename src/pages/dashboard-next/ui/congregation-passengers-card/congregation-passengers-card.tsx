import { useRef } from "react";
import Link from "next/link";
import { Users } from "lucide-react";

import { getActiveEventDays, type Event } from "@/entities/event";
import { PAYMENT_STATUS_LABELS } from "@/entities/event-passenger";
import { useQuery } from "@/shared/api";
import { routes } from "@/shared/config";
import { formatInteger, formatWeekdayShort, getInitials } from "@/shared/lib";
import { PanelErrorState } from "@/shared/ui/panel-error-state";
import { SkeletonTableRows } from "@/shared/ui/skeleton";

import { congregationPassengersOptions } from "../../api";
import { describePassengerPayment, type CongregationPassenger } from "../../model";
import { OverviewCard } from "../overview-card";

import styles from "./congregation-passengers-card.module.css";

const SKELETON_ROWS = 6;

type CongregationPassengersCardProps = Readonly<{ event: Event; congregationId: string }>;

/** Os primeiros inscritos da congregação, com os dias e o pagamento de cada um. */
export function CongregationPassengersCard({ event, congregationId }: CongregationPassengersCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const { data, isError, refetch } = useQuery(congregationPassengersOptions(event.id, congregationId));
  const total = data?.total ?? 0;
  const activeDays = getActiveEventDays(event.days ?? []);

  // O botão some assim que a nova tentativa começa.
  function retry() {
    cardRef.current?.focus();
    void refetch();
  }

  // Parte dos dias do evento, que vêm em ordem: a API não ordena os do passageiro.
  function describeTrip({ days }: CongregationPassenger): string {
    return activeDays
      .filter(({ id }) => days.some((day) => day.id === id))
      .map(({ date }) => formatWeekdayShort(date))
      .join(" · ");
  }

  return (
    <OverviewCard
      ref={cardRef}
      title="Passageiros da congregação"
      aside={
        total > 0 && (
          <Link href={routes.eventEnrollments(event.id)} className={styles.link}>
            {total === 1 ? "Ver o inscrito" : `Ver os ${formatInteger(total)}`}
          </Link>
        )
      }
    >
      {!data && !isError && <SkeletonTableRows rows={SKELETON_ROWS} />}
      {!data && isError && <PanelErrorState title="Não foi possível carregar os passageiros" onRetry={retry} />}

      {data && total === 0 && (
        <div className={styles.empty}>
          <Users size={24} strokeWidth={1.8} aria-hidden="true" className={styles.emptyIcon} />
          <p className={styles.emptyTitle}>Ninguém inscrito ainda</p>
          <p className={styles.emptyDescription}>
            Quem a congregação inscrever neste evento aparece aqui, com os dias e o pagamento.
          </p>
        </div>
      )}

      {total > 0 && (
        <ul className={styles.list}>
          {data?.passengers.map((passenger) => (
            <li key={passenger.id} className={styles.row} data-payment={passenger.paymentStatus}>
              <span className={styles.avatar} aria-hidden="true">
                {getInitials(passenger.name)}
              </span>
              <span className={styles.identity}>
                <span className={styles.name}>{passenger.name}</span>
                <span className={styles.days}>{describeTrip(passenger)}</span>
              </span>
              <span className={styles.payment}>
                <span className={styles.amount}>{describePassengerPayment(passenger)}</span>
                <span className={styles.status}>{PAYMENT_STATUS_LABELS[passenger.paymentStatus]}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  );
}
