import type { CSSProperties } from "react";

import { BusSeatMap, countFreeSeats, type BusOccupancy } from "@/entities/bus";
import { pluralize } from "@/shared/lib";
import { PanelAction } from "@/shared/ui/panel-action";

import styles from "./bus-stage.module.css";

type BusStageProps = Readonly<{
  buses: BusOccupancy[];
  isDesktop: boolean;
  /** Os ônibus chegam da esquerda, e não da direita. */
  isGoingBack?: boolean;
  /** Abre os passageiros do ônibus. Sem ela, a ação aparece com "Em breve". */
  onSelectBus?: (busId: string) => void;
  onClearFilter: () => void;
}>;

/**
 * Os ônibus do dia: no desktop, as plantas em pé, lado a lado; no celular e no tablet, um
 * carrossel de cartões com a planta deitada. A vaga inteira abre o ônibus: o botão "Passageiros" se
 * estende sobre a planta, para o teclado ter uma parada só por ônibus.
 */
export function BusStage({ buses, isDesktop, isGoingBack = false, onSelectBus, onClearFilter }: BusStageProps) {
  function getFreeText(bus: BusOccupancy): string {
    const free = countFreeSeats(bus);

    return free === 0 ? "Lotado" : `${free} ${pluralize(free, "livre", "livres")}`;
  }

  // Com a empresa em um só deles, os outros guardam a linha, para os textos ficarem alinhados.
  const hasCompany = buses.some((bus) => bus.label);

  function renderCompany(bus: BusOccupancy) {
    return (
      hasCompany && (
        <span className={styles.company} title={bus.label ?? undefined}>
          {bus.label}
        </span>
      )
    );
  }

  // O atraso de cada um na entrada sai da posição.
  function getEntryStyle(index: number) {
    return { "--bus-index": index } as CSSProperties;
  }

  function renderBay(bus: BusOccupancy, index: number) {
    return (
      <li
        key={bus.id}
        className={styles.bay}
        data-full={countFreeSeats(bus) === 0 || undefined}
        style={getEntryStyle(index)}
      >
        <span className={styles.plan}>
          <BusSeatMap bus={bus} orientation="vertical" />
        </span>
        <div className={styles.caption}>
          <span className={styles.name}>Ônibus {bus.number}</span>
          {renderCompany(bus)}
          <span className={styles.free}>{getFreeText(bus)}</span>
          {onSelectBus && (
            <button
              type="button"
              className={styles.passengers}
              aria-label={`Passageiros do ônibus ${bus.number}`}
              onClick={() => onSelectBus(bus.id)}
            >
              Passageiros
            </button>
          )}
          {!onSelectBus && (
            <span className={styles.soon}>
              Passageiros <span className={styles.soonTag}>Em breve</span>
            </span>
          )}
        </div>
      </li>
    );
  }

  function renderCardContent(bus: BusOccupancy) {
    return (
      <>
        <span className={styles.cardHeading}>
          <span className={styles.name}>Ônibus {bus.number}</span>
          <span className={styles.ratio}>
            {bus.occupiedSeats.length}/{bus.capacity}
          </span>
        </span>
        {renderCompany(bus)}
        <BusSeatMap bus={bus} orientation="horizontal" />
        <span className={styles.free}>{getFreeText(bus)}</span>
      </>
    );
  }

  function renderCard(bus: BusOccupancy, index: number) {
    return (
      <li
        key={bus.id}
        className={styles.slide}
        data-full={countFreeSeats(bus) === 0 || undefined}
        style={getEntryStyle(index)}
      >
        {onSelectBus && (
          <button type="button" className={styles.card} onClick={() => onSelectBus(bus.id)}>
            {renderCardContent(bus)}
          </button>
        )}
        {!onSelectBus && <div className={styles.card}>{renderCardContent(bus)}</div>}
      </li>
    );
  }

  if (buses.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyText}>Nenhum ônibus neste filtro</p>
        <PanelAction label="Ver todos os ônibus" onClick={onClearFilter} />
      </div>
    );
  }

  if (isDesktop) {
    return (
      <ul className={styles.stage} aria-label="Ônibus do dia" data-back={isGoingBack || undefined}>
        {buses.map(renderBay)}
      </ul>
    );
  }

  // Sem botões dentro, o carrossel precisa receber o foco para rolar pelo teclado.
  return (
    <ul className={styles.carousel} aria-label="Ônibus do dia" tabIndex={onSelectBus ? undefined : 0}>
      {buses.map(renderCard)}
    </ul>
  );
}
