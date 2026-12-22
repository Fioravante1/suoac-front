"use client";

import { useRef, useState } from "react";
import { AlertCircle, ChevronRight, Info, Users } from "lucide-react";

import type { Congregation } from "@/entities/congregation";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { formatCommittedCount } from "../../model";
import { EventCongregationsList } from "../event-congregations-list";
import { EventCongregationsPicker } from "../event-congregations-picker";

import styles from "./event-congregations-field.module.css";

const EMPTY_SELECTION_ERROR = "Marque pelo menos uma congregação. Para todas participarem, ligue a opção acima.";

type EventCongregationsFieldProps = Readonly<{
  congregations: readonly Congregation[];
  selectedIds: readonly string[];
  enrolledByCongregation: Readonly<Record<string, number>>;
  eventTitle?: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onChange: (nextIds: string[]) => void;
  disabled?: boolean;
  isBusy?: boolean;
  error?: string;
}>;

/**
 * Área de escolha das congregações participantes quando o interruptor geral está desligado.
 *
 * No desktop (1280px+) mostra a lista inline com busca e ações em lote; no celular e no tablet
 * mostra uma linha de resumo que abre o seletor em sheet ou modal central.
 */
export function EventCongregationsField({
  congregations,
  selectedIds,
  enrolledByCongregation,
  eventTitle,
  isLoading,
  isError,
  onRetry,
  onChange,
  disabled = false,
  isBusy = false,
  error,
}: EventCongregationsFieldProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const isReady = !isLoading && !isError && congregations.length > 0;
  const isEmptyCircuit = !isLoading && !isError && congregations.length === 0;
  const fieldError = isReady ? error : undefined;
  const visibleError = fieldError ?? (isReady && selectedIds.length === 0 ? EMPTY_SELECTION_ERROR : undefined);
  const hasError = Boolean(visibleError);
  const committedLabel = formatCommittedCount(selectedIds.length, congregations.length);

  return (
    <div className={styles.root}>
      {isLoading && (
        <div className={styles.loading} role="status" aria-label="Carregando congregações">
          <Skeleton height="2.75rem" borderRadius="var(--suoac-radius-control)" />
          <div className={styles.loadingRows}>
            <Skeleton height="2.5rem" borderRadius="var(--suoac-radius-sm)" />
            <Skeleton height="2.5rem" borderRadius="var(--suoac-radius-sm)" />
            <Skeleton height="2.5rem" borderRadius="var(--suoac-radius-sm)" />
          </div>
        </div>
      )}

      {!isLoading && isError && (
        <div className={styles.loadError} role="alert">
          <div className={styles.loadErrorBody}>
            <AlertCircle size={18} strokeWidth={2} aria-hidden="true" className={styles.errorIcon} />
            <span>Não foi possível carregar as congregações do circuito.</span>
          </div>
          <Button type="button" variant="secondary" size="small" onClick={onRetry}>
            Tentar de novo
          </Button>
        </div>
      )}

      {isEmptyCircuit && <p className={styles.emptyCircuit}>Nenhuma congregação ativa cadastrada neste circuito.</p>}

      {isReady && (
        <>
          <div className={styles.compactTrigger}>
            <button
              ref={triggerRef}
              type="button"
              className={[styles.summaryButton, hasError && styles.summaryButtonError].filter(Boolean).join(" ")}
              onClick={() => setIsPickerOpen(true)}
              disabled={isBusy}
            >
              <span className={styles.summaryLeading}>
                <span className={styles.summaryIcon} aria-hidden="true">
                  <Users size={18} strokeWidth={1.9} />
                </span>
                <span className={styles.summaryText}>
                  <span className={styles.summaryTitle}>Congregações participantes</span>
                  <span className={styles.summaryCount}>{committedLabel}</span>
                </span>
              </span>
              <span className={styles.summaryAction}>
                <span>{disabled ? "Ver" : "Escolher"}</span>
                <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
              </span>
            </button>

            <EventCongregationsPicker
              open={isPickerOpen}
              congregations={congregations}
              selectedIds={selectedIds}
              enrolledByCongregation={enrolledByCongregation}
              eventTitle={eventTitle}
              disabled={disabled}
              onConfirm={onChange}
              onClose={() => setIsPickerOpen(false)}
              returnFocusRef={triggerRef}
            />
          </div>

          <div className={styles.desktopInline}>
            <EventCongregationsList
              congregations={congregations}
              selectedIds={selectedIds}
              enrolledByCongregation={enrolledByCongregation}
              onChange={onChange}
              layout="desktop"
              disabled={disabled}
              hasError={hasError}
            />
          </div>
        </>
      )}

      {visibleError && (
        <p role="alert" className={styles.error}>
          <AlertCircle size={16} strokeWidth={2} aria-hidden="true" className={styles.errorIcon} />
          <span>{visibleError}</span>
        </p>
      )}

      <div role="note" className={styles.infoNote}>
        <span className={styles.infoNoteIcon} aria-hidden="true">
          <Info size={16} strokeWidth={1.8} />
        </span>
        <span>
          Quem ficar de fora não vê o evento, não recebe o aviso de publicação e não entra nas listas nem no painel.
          Congregações criadas depois só participam com a opção acima ligada.
        </span>
      </div>
    </div>
  );
}
