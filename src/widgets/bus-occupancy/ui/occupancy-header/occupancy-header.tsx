import { useRef, type RefObject } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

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
  /**
   * Cadastro de ônibus a qualquer momento, e não só quando o dia enche. `onAdd` recebe o botão, que
   * segue na tela e retoma o foco.
   */
  addBus?: Readonly<{ dayTitle: string; onAdd: (returnFocusRef: RefObject<HTMLElement | null>) => void }>;
}>;

/** Título do bloco, com o que o acompanha em cada largura. */
export function OccupancyHeader({
  titleId,
  hint,
  hasLegend = false,
  hasBusesLink = false,
  addBus,
}: OccupancyHeaderProps) {
  const addBusRef = useRef<HTMLButtonElement>(null);

  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          Ocupação dos ônibus
        </h2>
        {hint && <p className={styles.hint}>{hint}</p>}
      </div>

      <div className={styles.tools}>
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

        {addBus && (
          <button
            ref={addBusRef}
            type="button"
            className={styles.add}
            aria-label={`Adicionar ônibus, ${addBus.dayTitle}`}
            onClick={() => addBus.onAdd(addBusRef)}
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            <span className={styles.addLabel}>Adicionar ônibus</span>
          </button>
        )}
      </div>
    </header>
  );
}
