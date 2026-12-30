"use client";

import { useState } from "react";
import { Ban, Download } from "lucide-react";

import type { Event } from "@/entities/event";
import {
  REFUND_STATUS_LABELS,
  REFUND_STATUSES,
  refundsSummaryOptions,
  type CongregationRefundStatus,
} from "@/entities/refund";
import { CongregationRefundsModal } from "@/features/event/manage-refunds";
import { useQuery } from "@/shared/api";
import { redirectToSessionExpired } from "@/shared/auth";
import { downloadResponseAsFile, formatCurrencyCompact, pluralize } from "@/shared/lib";
import { Skeleton } from "@/shared/ui/skeleton";
import { useToast } from "@/shared/ui/toast";

import { formatCancellationHeader } from "../../model";
import { ComingSoonButton } from "../coming-soon-button";

import styles from "./panel-cancelled-state.module.css";

const STATUS_TONE: Record<CongregationRefundStatus, string> = {
  [REFUND_STATUSES.REFUNDED]: "success",
  [REFUND_STATUSES.IN_PROGRESS]: "attention",
  [REFUND_STATUSES.PENDING]: "critical",
};

/**
 * Evento cancelado com resumo real de devoluções por congregação, registro/estorno
 * de devoluções (via modal) e exportação da lista em planilha.
 */
export function PanelCancelledState({ event }: Readonly<{ event: Event }>) {
  const toast = useToast();
  const [selectedCongregationId, setSelectedCongregationId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const summary = useQuery({ ...refundsSummaryOptions(event.id), throwOnError: false });
  const header = formatCancellationHeader(event);
  const totals = summary.data?.totals;
  const congregations = summary.data?.congregations ?? [];
  const selectedCongregation = congregations.find((item) => item.congregationId === selectedCongregationId) ?? null;

  async function handleExport() {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/events/${event.id}/refunds/export?format=xlsx`);
      if (response.status === 401) {
        redirectToSessionExpired();
        return;
      }

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message ?? "Não foi possível exportar a lista de devoluções.");
      }

      await downloadResponseAsFile(response, `devolucoes-${event.id}.xlsx`);
      toast.success("Lista de devoluções exportada.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível exportar a lista de devoluções.";
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  }

  const affectedCongregations = totals?.affectedCongregations ?? 0;
  const kpis = [
    {
      label: "Passageiros afetados",
      value: totals?.affectedPassengers,
      subtitle: `em ${affectedCongregations} ${pluralize(affectedCongregations, "congregação", "congregações")}`,
      tone: "normal",
    },
    {
      label: "A devolver",
      value: totals ? formatCurrencyCompact(totals.totalReceived) : undefined,
      subtitle: `${totals?.paidPassengers ?? 0} com pagamento`,
      tone: "critical",
    },
    {
      label: "Já devolvido",
      value: totals ? formatCurrencyCompact(totals.totalRefunded) : undefined,
      subtitle: `${totals?.refundedPercentage ?? 0}%`,
      tone: "success",
    },
    {
      label: "Congregações quitadas",
      value: totals ? `${totals.settledCongregations}/${totals.totalCongregations}` : undefined,
      subtitle: "devoluções concluídas",
      tone: "normal",
    },
  ];

  return (
    <section className={styles.layout} aria-label="Evento cancelado">
      <div className={styles.banner}>
        <span className={styles.icon}>
          <Ban size={22} aria-hidden="true" />
        </span>
        <div className={styles.message}>
          <div className={styles.compact}>
            <h1>{header.compactTitle}</h1>
            <p>{header.compactSubtitle}</p>
          </div>
          <div className={styles.desktop}>
            <h1>{header.desktopTitle}</h1>
            <p>{header.desktopSubtitle}</p>
          </div>
        </div>
        <div className={styles.compact}>
          <ComingSoonButton label="Duplicar como novo" />
        </div>
      </div>

      {summary.isError && (
        <p role="alert">
          Não foi possível carregar o resumo de devoluções.{" "}
          <button type="button" onClick={() => void summary.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}

      <div className={styles.kpis}>
        {kpis.map((kpi) => (
          <div className={styles.kpi} key={kpi.label}>
            <span>{kpi.label}</span>
            {summary.isPending && <Skeleton className={styles.skeleton} />}
            {!summary.isPending && (
              <>
                <strong data-tone={kpi.tone}>{kpi.value ?? "—"}</strong>
                <small>{totals ? kpi.subtitle : "Resumo indisponível"}</small>
              </>
            )}
          </div>
        ))}
      </div>

      <section className={styles.refunds} aria-label="Devoluções por congregação">
        <header>
          <div className={styles.refundsHeading}>
            <h2>Devoluções por congregação</h2>
            <small>Cada coordenador marca quando devolver aos passageiros</small>
          </div>
          <button
            type="button"
            className={styles.exportButton}
            disabled={isExporting || summary.isPending}
            onClick={() => void handleExport()}
          >
            <Download size={14} aria-hidden="true" />
            <span>{isExporting ? "Exportando..." : "Exportar lista"}</span>
          </button>
        </header>

        {summary.isPending && <Skeleton className={styles.skeleton} />}
        {summary.isSuccess && congregations.length === 0 && <p>Nenhuma congregação com pagamentos registrados.</p>}
        {congregations.map((item) => {
          const tone = STATUS_TONE[item.status];
          return (
            <button
              type="button"
              className={styles.row}
              key={item.congregationId}
              onClick={() => setSelectedCongregationId(item.congregationId)}
            >
              <span className={styles.congregationInfo}>
                <strong>{item.congregationName}</strong>
                <small>
                  {item.totalPassengers} {pluralize(item.totalPassengers, "passageiro")} ·{" "}
                  {formatCurrencyCompact(item.totalReceived)}
                </small>
              </span>

              <span className={styles.progressCell}>
                <span
                  role="progressbar"
                  aria-label={`Progresso de devolução de ${item.congregationName}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.refundedPercentage}
                  className={styles.progressTrack}
                >
                  <span
                    className={styles.progressFill}
                    data-tone={tone}
                    style={{ width: `${item.refundedPercentage}%` }}
                  />
                </span>
                <span className={styles.percentage}>{item.refundedPercentage}%</span>
              </span>

              <span className={styles.badge} data-tone={tone}>
                {REFUND_STATUS_LABELS[item.status]}
              </span>
            </button>
          );
        })}
      </section>

      <CongregationRefundsModal
        eventId={event.id}
        congregation={selectedCongregation}
        onClose={() => setSelectedCongregationId(null)}
      />
    </section>
  );
}
