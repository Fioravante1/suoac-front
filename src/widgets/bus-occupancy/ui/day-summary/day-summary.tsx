import { Clock } from "lucide-react";

import type { EventDayOccupancy } from "@/entities/bus";
import { formatInteger } from "@/shared/lib";

import {
  getCapacityWarning,
  getDayHeadline,
  getDayPercentage,
  getDayTitle,
  getDayTone,
  getWaitingMessage,
} from "../../model";
import { OccupancyAction } from "../occupancy-action";

import styles from "./day-summary.module.css";

type DaySummaryProps = Readonly<{
  day: EventDayOccupancy;
  isDesktop: boolean;
  canAddBus: boolean;
  onAddBus?: () => void;
  onShowWithoutSeat: () => void;
}>;

/** O dia em números: lugares livres ou gente sem poltrona, a barra e o aviso com o que fazer. */
export function DaySummary({ day, isDesktop, canAddBus, onAddBus, onShowWithoutSeat }: DaySummaryProps) {
  const headline = getDayHeadline(day);
  const percentage = getDayPercentage(day);
  const tone = getDayTone(day);
  const taken = `${formatInteger(day.occupied)} de ${formatInteger(day.capacity)}`;
  const isWaiting = day.withoutSeat > 0;
  // Os avisos de 80% e 95% são só do desktop, como no desenho.
  const capacityWarning = isDesktop ? getCapacityWarning(day) : null;
  const canAddFromWarning = canAddBus && tone === "critical";

  return (
    <div className={styles.summary} data-tone={tone}>
      {isDesktop && <span className={styles.day}>{getDayTitle(day)}</span>}

      <div className={styles.figures}>
        <p className={styles.headline}>
          <span className={styles.value}>{headline.value}</span> <span className={styles.label}>{headline.label}</span>
        </p>
        {isDesktop && (
          <span className={styles.taken}>
            {taken} ocupados · {percentage}%
          </span>
        )}
        {!isDesktop && (
          <span className={styles.taken}>
            <span>{taken}</span> <span>{formatInteger(day.buses.length)} ônibus</span>
          </span>
        )}
      </div>

      <div
        className={styles.track}
        role="progressbar"
        aria-label="Ocupação do dia"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <span className={styles.bar} style={{ width: `${percentage}%` }} />
      </div>

      {isDesktop && (
        <span className={styles.schedule}>
          <Clock size={14} strokeWidth={1.8} aria-hidden="true" />
          Saída {day.departureTime} · retorno {day.returnTime}
        </span>
      )}

      {isWaiting && (
        <div className={styles.notice}>
          <p className={styles.noticeText}>{getWaitingMessage(day)}</p>
          <div className={styles.actions}>
            {canAddBus && <OccupancyAction label="Adicionar ônibus" variant="primary" onClick={onAddBus} />}
            <OccupancyAction label="Ver passageiros" onClick={onShowWithoutSeat} />
          </div>
        </div>
      )}

      {capacityWarning && (
        <div className={styles.notice}>
          <p className={styles.noticeText}>{capacityWarning}</p>
          {canAddFromWarning && <OccupancyAction label="Adicionar ônibus" variant="primary" onClick={onAddBus} />}
        </div>
      )}
    </div>
  );
}
