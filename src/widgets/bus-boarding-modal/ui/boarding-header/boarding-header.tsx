import { ChevronLeft, ChevronRight } from "lucide-react";

import type { BusOccupancy, EventDayOccupancy } from "@/entities/bus";

import { getDayTitle } from "../../model";

import styles from "./boarding-header.module.css";

type BoardingHeaderProps = Readonly<{
  day: EventDayOccupancy;
  bus: BusOccupancy;
  /** `null` enquanto os passageiros não chegam. */
  openPayments: number | null;
  onClose: () => void;
  onOpenBus: (busId: string) => void;
}>;

/** Qual ônibus é, de que dia, quantos lugares restam e quantos ainda devem, com o vizinho de cada lado. */
export function BoardingHeader({ day, bus, openPayments, onClose, onOpenBus }: BoardingHeaderProps) {
  const buses = day.buses.toSorted((a, b) => a.number - b.number);
  const position = buses.findIndex(({ id }) => id === bus.id);
  const previousBus = buses[position - 1];
  const nextBus = buses[position + 1];
  const occupied = bus.occupiedSeats.length;

  return (
    <header className={styles.header}>
      <button type="button" className={styles.back} aria-label="Voltar ao painel" onClick={onClose}>
        <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
        <span className={styles.wideOnly}>Voltar ao painel</span>
      </button>

      <div className={styles.heading}>
        <div className={styles.titleRow}>
          <h2 className={styles.title}>Ônibus {bus.number}</h2>
          {bus.label && (
            <span className={styles.company} title={bus.label}>
              {bus.label}
            </span>
          )}
        </div>
        <p className={styles.day}>
          {getDayTitle(day.date)}
          <span className={styles.compactOnly}>
            {" "}
            · {occupied} de {bus.capacity} lugares
          </span>
          <span className={styles.wideOnly}>
            {" "}
            · saída {day.departureTime} · retorno {day.returnTime}
          </span>
        </p>
      </div>

      <nav className={styles.neighbors} aria-label="Ônibus do dia">
        <span className={styles.escHint}>Esc para fechar</span>
        <button
          type="button"
          className={styles.neighbor}
          aria-label={previousBus ? `Ônibus anterior, ônibus ${previousBus.number}` : "Ônibus anterior"}
          disabled={!previousBus}
          onClick={() => previousBus && onOpenBus(previousBus.id)}
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span className={styles.wideOnly}>{previousBus ? `Ônibus ${previousBus.number}` : "Anterior"}</span>
        </button>
        <button
          type="button"
          className={styles.neighbor}
          aria-label={nextBus ? `Próximo ônibus, ônibus ${nextBus.number}` : "Próximo ônibus"}
          disabled={!nextBus}
          onClick={() => nextBus && onOpenBus(nextBus.id)}
        >
          <span className={styles.wideOnly}>{nextBus ? `Ônibus ${nextBus.number}` : "Próximo"}</span>
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </nav>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>ocupados</dt>
          <dd>
            {occupied}
            <span className={styles.capacity}>/{bus.capacity}</span>
          </dd>
        </div>
        <div className={styles.stat} data-tone="free">
          <dt>livres</dt>
          <dd>{Math.max(0, bus.capacity - occupied)}</dd>
        </div>
        <div className={styles.stat} data-tone="open">
          <dt>pagamento em aberto</dt>
          <dd>{openPayments ?? "–"}</dd>
        </div>
      </dl>
    </header>
  );
}
