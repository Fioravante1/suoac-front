import type { Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { BUS_FILTERS, BUS_FILTER_LABELS, countBusFilters, type BusFilter, type BusOccupancy } from "@/entities/bus";

import { BUS_OCCUPANCY_PAGE_SIZE } from "../../model";

import styles from "./bus-filter-bar.module.css";

type BusFilterBarProps = Readonly<{
  /** Todos os ônibus do dia, de onde saem as contagens. */
  buses: BusOccupancy[];
  filter: BusFilter;
  onFilterChange: (filter: BusFilter) => void;
  /** O filtro Todos, para receber o foco quando outra ação volta a ele. */
  allFilterRef?: Ref<HTMLButtonElement>;
  /** A paginação do desktop. O carrossel do celular e do tablet não tem páginas. */
  pagination?: {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
}>;

/** Filtros rápidos do dia, com contagem, e as setas que trocam os quatro ônibus à vista. */
export function BusFilterBar({ buses, filter, onFilterChange, allFilterRef, pagination }: BusFilterBarProps) {
  const counts = countBusFilters(buses);

  function getRangeText(page: number): string {
    const total = counts[filter];

    if (total === 0) return "0 de 0";

    const first = (page - 1) * BUS_OCCUPANCY_PAGE_SIZE + 1;
    const last = Math.min(total, page * BUS_OCCUPANCY_PAGE_SIZE);

    return `${first}–${last} de ${total}`;
  }

  // `aria-disabled`, e não `disabled`: chegar à última página pelo teclado não pode derrubar o foco.
  function renderArrow(label: string, targetPage: number, Icon: typeof ChevronLeft) {
    if (!pagination) return null;

    const isUnavailable = targetPage < 1 || targetPage > pagination.totalPages;

    return (
      <button
        type="button"
        className={styles.arrow}
        aria-label={label}
        aria-disabled={isUnavailable || undefined}
        onClick={isUnavailable ? undefined : () => pagination.onPageChange(targetPage)}
      >
        <Icon size={16} aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className={styles.bar}>
      <div className={styles.filters} role="group" aria-label="Filtrar ônibus">
        {Object.values(BUS_FILTERS).map((option) => (
          <button
            key={option}
            ref={option === BUS_FILTERS.ALL ? allFilterRef : undefined}
            type="button"
            className={styles.filter}
            aria-pressed={option === filter}
            onClick={() => onFilterChange(option)}
          >
            {BUS_FILTER_LABELS[option]} <span className={styles.count}>{counts[option]}</span>
          </button>
        ))}
      </div>

      {pagination && (
        <div className={styles.pager}>
          <span className={styles.range} aria-live="polite">
            {getRangeText(pagination.page)}
          </span>
          {renderArrow("Ônibus anteriores", pagination.page - 1, ChevronLeft)}
          {renderArrow("Próximos ônibus", pagination.page + 1, ChevronRight)}
        </div>
      )}
    </div>
  );
}
