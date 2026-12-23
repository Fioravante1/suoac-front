import { Bus, BusFront, CalendarX2, Plus } from "lucide-react";

import type { EventDayOccupancy } from "@/entities/bus";

import { DAY_STATES, getCancelledTitle, getDayState, getWithoutBusesText } from "../../model";
import { OccupancyAction } from "../occupancy-action";

import styles from "./occupancy-empty-state.module.css";

/** Poltronas da planta ilustrativa: oito fileiras de quatro. */
const OUTLINE_SEATS = Array.from({ length: 32 }, (_, index) => index);

type OccupancyEmptyStateProps = Readonly<{
  day: EventDayOccupancy;
  isDesktop: boolean;
  canAddBus: boolean;
  onAddBus?: () => void;
}>;

/** O que ocupa o lugar das plantas quando o dia não tem ônibus ou foi cancelado. */
export function OccupancyEmptyState({ day, isDesktop, canAddBus, onAddBus }: OccupancyEmptyStateProps) {
  if (getDayState(day) === DAY_STATES.CANCELLED) {
    return (
      <div className={styles.panel} data-kind="cancelled">
        <span className={styles.icon}>
          <CalendarX2 size={22} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h3 className={styles.title}>{getCancelledTitle(day)}</h3>
        <p className={styles.description}>
          As poltronas foram liberadas e ninguém novo será alocado neste dia. Os outros dias continuam iguais.
        </p>
      </div>
    );
  }

  const { title, description, need } = getWithoutBusesText(day);

  return (
    <div className={styles.panel} data-kind="without-buses">
      {isDesktop && (
        <div className={styles.outline} aria-hidden="true">
          {OUTLINE_SEATS.map((seat) => (
            <span key={seat} className={styles.outlineSeat} />
          ))}
        </div>
      )}
      {!isDesktop && (
        <span className={styles.icon}>
          <BusFront size={26} strokeWidth={1.7} aria-hidden="true" />
        </span>
      )}
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.description}>{description}</p>
        {need && (
          <p className={styles.need}>
            {isDesktop && <Bus size={18} strokeWidth={1.8} aria-hidden="true" className={styles.needIcon} />}
            {need}
          </p>
        )}
        {canAddBus && (
          <OccupancyAction label="Adicionar ônibus" variant="primary" size="large" icon={Plus} onClick={onAddBus} />
        )}
      </div>
    </div>
  );
}
