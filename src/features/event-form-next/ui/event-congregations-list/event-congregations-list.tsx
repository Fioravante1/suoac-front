"use client";

import { useMemo, useState } from "react";
import { Lock, Search } from "lucide-react";

import type { Congregation } from "@/entities/congregation";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { EmptyState } from "@/shared/ui/empty-state";
import { TextFieldNext } from "@/shared/ui/text-field-next";

import {
  clearVisibleIds,
  filterCongregations,
  formatCompactBulkLabel,
  formatCongregationMeta,
  formatDesktopBulkLabels,
  formatEnrolledBadge,
  formatLockedCongregationsNote,
  formatSelectionCount,
  markVisibleIds,
  sortCongregationIds,
} from "../../model";

import styles from "./event-congregations-list.module.css";

type EventCongregationsListProps = Readonly<{
  congregations: readonly Congregation[];
  selectedIds: readonly string[];
  enrolledByCongregation: Readonly<Record<string, number>>;
  onChange: (nextIds: string[]) => void;
  /** `desktop` mostra dois botões em lote na barra; `compact` (sheet e tablet) usa um único botão. */
  layout: "desktop" | "compact";
  disabled?: boolean;
  hasError?: boolean;
}>;

/**
 * Busca, barra de contagem e lista marcável de congregações do circuito.
 *
 * Compartilhada entre a lista inline do desktop e o seletor em sheet/modal do celular e do tablet.
 * Congregações com passageiros inscritos aparecem travadas com cadeado e resistem às ações em lote.
 */
export function EventCongregationsList({
  congregations,
  selectedIds,
  enrolledByCongregation,
  onChange,
  layout,
  disabled = false,
  hasError = false,
}: EventCongregationsListProps) {
  const [query, setQuery] = useState("");
  const isCompact = layout === "compact";
  const isSearching = query.trim().length > 0;

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  // Trava apenas congregações já marcadas que têm inscritos: se uma congregação desmarcada ganhou
  // inscritos concorrentemente (422 CONGREGATION_HAS_ENROLLMENTS), o usuário ainda consegue remarcá-la.
  const lockedIds = useMemo(
    () =>
      new Set(
        congregations
          .filter(
            (congregation) => selectedSet.has(congregation.id) && (enrolledByCongregation[congregation.id] ?? 0) > 0,
          )
          .map((congregation) => congregation.id),
      ),
    [congregations, enrolledByCongregation, selectedSet],
  );
  const visible = useMemo(() => filterCongregations(congregations, query), [congregations, query]);

  const allVisibleSelected = visible.length > 0 && visible.every((item) => selectedSet.has(item.id));
  const removableSelectedVisibleCount = visible.filter(
    (item) => selectedSet.has(item.id) && !lockedIds.has(item.id),
  ).length;

  const countLabel = formatSelectionCount(selectedIds.length, congregations.length);
  const desktopLabels = formatDesktopBulkLabels(visible.length, isSearching);
  const compactLabel = formatCompactBulkLabel(allVisibleSelected, isSearching);
  const isCompactActionDisabled =
    disabled || visible.length === 0 || (allVisibleSelected && removableSelectedVisibleCount === 0);

  function toggleOne(congregationId: string) {
    if (disabled || lockedIds.has(congregationId)) return;

    if (selectedSet.has(congregationId)) {
      onChange(sortCongregationIds(selectedIds.filter((id) => id !== congregationId)));
      return;
    }

    onChange(sortCongregationIds([...selectedIds, congregationId]));
  }

  function handleMarkVisible() {
    if (disabled || visible.length === 0) return;

    onChange(markVisibleIds(selectedIds, visible));
  }

  function handleClearVisible() {
    if (disabled || removableSelectedVisibleCount === 0) return;

    onChange(clearVisibleIds(selectedIds, visible, lockedIds));
  }

  function handleCompactBulk() {
    if (allVisibleSelected) {
      handleClearVisible();
      return;
    }

    handleMarkVisible();
  }

  return (
    <div className={styles.root}>
      <TextFieldNext
        label="Buscar congregação"
        placeholder="Nome, código ou cidade"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        icon={<Search size={18} strokeWidth={1.8} aria-hidden="true" />}
      />

      {!disabled && lockedIds.size > 0 && (
        <div role="note" className={styles.lockedNote}>
          <span className={styles.lockedNoteIcon} aria-hidden="true">
            <Lock size={16} strokeWidth={1.8} />
          </span>
          <span>{formatLockedCongregationsNote(lockedIds.size, isCompact)}</span>
        </div>
      )}

      <div className={styles.toolbar}>
        <span role="status" aria-live="polite" className={styles.count}>
          {countLabel}
        </span>

        {!isCompact && visible.length > 0 && (
          <div className={styles.bulkGroup}>
            <Button
              type="button"
              variant="ghost"
              size="small"
              onClick={handleMarkVisible}
              disabled={disabled || allVisibleSelected}
            >
              {desktopLabels.mark}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="small"
              onClick={handleClearVisible}
              disabled={disabled || removableSelectedVisibleCount === 0}
            >
              {desktopLabels.clear}
            </Button>
          </div>
        )}

        {isCompact && visible.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="small"
            onClick={handleCompactBulk}
            disabled={isCompactActionDisabled}
          >
            {compactLabel}
          </Button>
        )}
      </div>

      <div
        className={[styles.listFrame, isCompact && styles.listFrameCompact, hasError && styles.listFrameError]
          .filter(Boolean)
          .join(" ")}
      >
        {visible.length === 0 && (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon={<Search size={36} strokeWidth={1.6} aria-hidden="true" />}
              title="Nenhuma congregação encontrada"
              description={`Nada com “${query.trim()}”. Busque pelo nome, pelo código ou pela cidade.`}
              action={
                <Button type="button" variant="ghost" size="small" onClick={() => setQuery("")}>
                  Limpar busca
                </Button>
              }
            />
          </div>
        )}

        {visible.length > 0 && (
          <ul className={styles.list} aria-label="Congregações participantes">
            {visible.map((congregation) => {
              const isSelected = selectedSet.has(congregation.id);
              const enrolledCount = enrolledByCongregation[congregation.id] ?? 0;
              const hasEnrolled = enrolledCount > 0;
              const isLocked = isSelected && hasEnrolled;
              const meta = formatCongregationMeta(congregation);

              return (
                <li
                  key={congregation.id}
                  className={[styles.row, isCompact && styles.rowCompact, isLocked && styles.rowLocked]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <Checkbox
                    className={styles.rowCheckbox}
                    checked={isSelected}
                    disabled={disabled || isLocked}
                    onChange={() => toggleOne(congregation.id)}
                    label={
                      <span
                        className={[styles.rowContent, isCompact && styles.rowContentCompact].filter(Boolean).join(" ")}
                      >
                        <span className={styles.nameGroup}>
                          <span className={styles.name}>{congregation.name}</span>
                          {hasEnrolled && (
                            <span className={styles.lockBadge}>
                              <Lock size={12} strokeWidth={2} aria-hidden="true" />
                              {formatEnrolledBadge(enrolledCount)}
                            </span>
                          )}
                        </span>
                        <span className={styles.meta}>{meta}</span>
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
