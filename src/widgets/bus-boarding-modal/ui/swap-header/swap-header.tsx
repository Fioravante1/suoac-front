import { useEffect, useRef } from "react";
import { ChevronLeft, X } from "lucide-react";

import { countFreeSeats, type BusOccupancy } from "@/entities/bus";
import { pluralize } from "@/shared/lib";

import { getOnWeekday, type SeatSwap } from "../../model";
import { SeatTile } from "../seat-tile";

import styles from "./swap-header.module.css";

type SwapHeaderProps = Readonly<{
  swap: SeatSwap;
  date: string;
  /** Os ônibus do dia com lugar livre. */
  buses: readonly BusOccupancy[];
  currentBusId: string;
  /** Trava a troca de ônibus e o cancelamento enquanto a confirmação corre. */
  isLocked: boolean;
  onOpenBus: (busId: string) => void;
  onCancel: () => void;
  onClose: () => void;
}>;

/** Quem está trocando de lugar e em quais ônibus do dia ainda cabe. */
export function SwapHeader({
  swap: { passenger, origin },
  date,
  buses,
  currentBusId,
  isLocked,
  onOpenBus,
  onCancel,
  onClose,
}: SwapHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // O botão que abriu a troca some com a ficha: o foco vem para o título, que diz o que fazer.
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

  return (
    <header className={styles.header}>
      <button type="button" className={styles.back} disabled={isLocked} onClick={onClose}>
        <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
        Voltar ao painel
      </button>

      <section className={styles.panel} aria-label="Trocar poltrona">
        <div className={styles.summary}>
          <SeatTile seatNumber={origin.seatNumber} tone="muted" className={styles.tile} />
          <div className={styles.heading}>
            <h2 ref={titleRef} tabIndex={-1} className={styles.title}>
              <span className={styles.wideOnly}>Escolha a nova poltrona de {passenger.name}</span>
              <span className={styles.compactOnly}>Nova poltrona de {passenger.name}</span>
            </h2>
            <p className={styles.origin}>
              <span className={styles.wideOnly}>{passenger.congregationName} · está</span>
              <span className={styles.compactOnly}>Está</span> no ônibus {origin.busNumber}, poltrona{" "}
              {origin.seatNumber}
            </p>
          </div>
          <button
            type="button"
            className={styles.cancel}
            aria-label="Cancelar troca"
            disabled={isLocked}
            onClick={onCancel}
          >
            <X size={20} strokeWidth={2} aria-hidden="true" className={styles.compactOnly} />
            <span className={styles.wideOnly}>Cancelar troca</span>
          </button>
        </div>

        <div className={styles.options} role="group" aria-label={`Ônibus com lugar livre ${getOnWeekday(date)}`}>
          <span className={styles.optionsLabel} aria-hidden="true">
            Ônibus com lugar livre {getOnWeekday(date)}
          </span>
          {buses.length === 0 && (
            <p role="status" className={styles.empty}>
              Nenhum ônibus com lugar livre agora.
            </p>
          )}
          <div className={styles.chips}>
            {buses.map((bus) => {
              const free = countFreeSeats(bus);

              return (
                <button
                  key={bus.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={bus.id === currentBusId}
                  disabled={isLocked}
                  onClick={() => onOpenBus(bus.id)}
                >
                  Ônibus {bus.number}{" "}
                  <span className={styles.free}>
                    {free} {pluralize(free, "livre")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </header>
  );
}
