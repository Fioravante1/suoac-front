import Link from "next/link";

import { routes } from "@/shared/config";

import styles from "./occupancy-header.module.css";

type OccupancyHeaderProps = Readonly<{
  titleId: string;
  /** Linha de apoio: o dia do evento, ou o convite para escolher um. */
  hint?: string;
  /** Legenda das poltronas, no desktop. */
  hasLegend?: boolean;
  /** Atalho para a tela Ônibus, no celular e no tablet, que não têm a aba. */
  hasBusesLink?: boolean;
}>;

/** Título do bloco, com o que o acompanha em cada largura. */
export function OccupancyHeader({ titleId, hint, hasLegend = false, hasBusesLink = false }: OccupancyHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          Ocupação dos ônibus
        </h2>
        {hint && <p className={styles.hint}>{hint}</p>}
      </div>

      {hasLegend && (
        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.swatch} data-occupied aria-hidden="true" />
            Ocupado
          </span>
          <span className={styles.legendItem}>
            <span className={styles.swatch} aria-hidden="true" />
            Livre
          </span>
        </div>
      )}

      {hasBusesLink && (
        <Link href={routes.buses} className={styles.link} aria-label="Ver todos os ônibus">
          Ver todos
        </Link>
      )}
    </header>
  );
}
