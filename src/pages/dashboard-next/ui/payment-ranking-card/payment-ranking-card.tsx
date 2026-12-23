import { useRef } from "react";
import Link from "next/link";
import { Wallet } from "lucide-react";

import { CONGREGATION_LIST_STATUSES } from "@/entities/congregation";
import { useQuery } from "@/shared/api";
import { routes } from "@/shared/config";
import { formatInteger, pluralize, useIsPanelDesktop } from "@/shared/lib";
import { PanelErrorState } from "@/shared/ui/panel-error-state";
import { SkeletonTableRows } from "@/shared/ui/skeleton";

import { eventOverviewOptions } from "../../api";
import {
  getLowestPaidCongregations,
  getTopPaidCongregations,
  isPaymentOnTrack,
  type OverviewCongregation,
  type RankedCongregation,
} from "../../model";
import { OverviewCard } from "../overview-card";

import styles from "./payment-ranking-card.module.css";

const DESKTOP_LIMIT = 10;
const COMPACT_LIMIT = 5;

type PaymentRankingCardProps = Readonly<{ eventId: string }>;

/**
 * Quanto cada congregação já pagou. O desktop mostra as 10 primeiras do circuito; o celular e o
 * tablet, com menos espaço, as 5 que mais precisam de atenção.
 */
export function PaymentRankingCard({ eventId }: PaymentRankingCardProps) {
  const isDesktop = useIsPanelDesktop();
  const cardRef = useRef<HTMLElement>(null);
  const { data, isError, refetch } = useQuery(eventOverviewOptions(eventId));
  const congregations = data?.congregations ?? [];
  const total = congregations.length;
  const hasPassengers = congregations.some(({ passengers }) => passengers > 0);
  const rows = selectRows(congregations);
  const hasFailed = isError && !data;
  const isLoading = !data && !isError;
  const isEmpty = Boolean(data) && rows.length === 0;

  // Sem ninguém inscrito, uma fila de traços não informa nada.
  function selectRows(all: readonly OverviewCongregation[]): RankedCongregation[] {
    if (!hasPassengers) return [];

    return isDesktop ? getTopPaidCongregations(all, DESKTOP_LIMIT) : getLowestPaidCongregations(all, COMPACT_LIMIT);
  }

  // O botão some assim que a nova tentativa começa.
  function retry() {
    cardRef.current?.focus();
    void refetch();
  }

  function renderBar(paidPercentage: number | null) {
    return (
      <span className={styles.track} aria-hidden="true">
        <span
          className={styles.fill}
          data-on-track={isPaymentOnTrack(paidPercentage ?? 0) || undefined}
          style={{ width: `${paidPercentage ?? 0}%` }}
        />
      </span>
    );
  }

  function renderPercentage(paidPercentage: number | null) {
    if (paidPercentage !== null) return <span className={styles.percentage}>{paidPercentage}%</span>;

    return (
      <span className={styles.percentage} role="img" aria-label="Sem valor a receber">
        —
      </span>
    );
  }

  const desktopTitle =
    total > DESKTOP_LIMIT ? `Ranking de pagamento · ${DESKTOP_LIMIT} primeiras` : "Ranking de pagamento";
  const linkLabel = total === 1 ? "Ver a congregação" : `Ver as ${formatInteger(total)} congregações`;
  // O título do bloco já diz do que se trata: "Ver as 20" basta onde falta espaço.
  const compactLinkLabel = total === 1 ? linkLabel : `Ver as ${formatInteger(total)}`;

  return (
    <OverviewCard
      ref={cardRef}
      title={isDesktop ? desktopTitle : "Pagamento por congregação"}
      aside={
        total > 0 && (
          <Link href={routes.congregations} className={styles.link} aria-label={linkLabel}>
            {isDesktop ? `${linkLabel} →` : compactLinkLabel}
          </Link>
        )
      }
    >
      {isLoading && <SkeletonTableRows rows={COMPACT_LIMIT} />}
      {hasFailed && <PanelErrorState title="Não foi possível carregar os pagamentos" onRetry={retry} />}

      {isEmpty && (
        <div className={styles.empty}>
          <Wallet size={24} strokeWidth={1.8} aria-hidden="true" className={styles.emptyIcon} />
          <p className={styles.emptyTitle}>Nada a receber ainda</p>
          <p className={styles.emptyDescription}>
            {hasPassengers
              ? "Nenhuma congregação tem valor a receber neste evento."
              : "Quando as congregações inscreverem passageiros, o pagamento de cada uma aparece aqui."}
          </p>
        </div>
      )}

      {rows.length > 0 && isDesktop && (
        <ol className={styles.list}>
          {rows.map(({ id, position, name, passengers, paidPercentage, listStatus }) => {
            const isFinalized = listStatus === CONGREGATION_LIST_STATUSES.FINALIZED;

            return (
              <li key={id} className={styles.row}>
                <span className={styles.position}>{position}</span>
                <span className={styles.name}>{name}</span>
                <span className={styles.passengers}>
                  {formatInteger(passengers)} {pluralize(passengers, "inscrito", "inscritos")}
                </span>
                <span className={styles.payment}>
                  {renderBar(paidPercentage)}
                  {renderPercentage(paidPercentage)}
                </span>
                <span className={styles.status} data-finalized={isFinalized || undefined}>
                  {isFinalized ? "Finalizada" : "Em andamento"}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {rows.length > 0 && !isDesktop && (
        <>
          <p className={styles.hint}>As que menos pagaram até agora</p>
          <ol className={styles.list}>
            {rows.map(({ id, position, name, paidPercentage }) => (
              <li key={id}>
                <Link href={routes.congregations} className={styles.compactRow}>
                  <span className={styles.position}>{position}</span>
                  <span className={styles.compactName}>
                    <span className={styles.name}>{name}</span>
                    {renderBar(paidPercentage)}
                  </span>
                  {renderPercentage(paidPercentage)}
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </OverviewCard>
  );
}
