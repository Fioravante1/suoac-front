import type { EventDayOccupancy } from "@/entities/bus";
import { formatDayMonth } from "@/shared/lib";

import {
  DAY_STATES,
  getCompactDayName,
  getDayCardText,
  getDayName,
  getDayPercentage,
  getDaySegmentText,
  getDayState,
  getDayTone,
} from "../../model";

import styles from "./day-selector.module.css";

type DaySelectorProps = Readonly<{
  days: EventDayOccupancy[];
  selectedDayId: string;
  isDesktop: boolean;
  onSelect: (dayId: string) => void;
}>;

/** Acima disso os cartões estreitam e o nome do dia encurta. */
const MAX_FULL_NAME_DAYS = 3;

/** Os dias do evento: cartões com percentual no desktop, controle segmentado no celular e no tablet. */
export function DaySelector({ days, selectedDayId, isDesktop, onSelect }: DaySelectorProps) {
  const getName = days.length > MAX_FULL_NAME_DAYS ? getCompactDayName : getDayName;

  function renderCard(day: EventDayOccupancy) {
    const { value, detail } = getDayCardText(day);

    return (
      <>
        <span className={styles.heading}>
          <span className={styles.name}>{getName(day)}</span>
          <span className={styles.date}>{formatDayMonth(day.date)}</span>
        </span>
        <span className={styles.figures}>
          <span className={styles.value}>{value}</span>
          {detail && <span className={styles.detail}>{detail}</span>}
        </span>
        <span className={styles.track}>
          <span className={styles.bar} style={{ width: `${getDayPercentage(day)}%` }} />
        </span>
      </>
    );
  }

  function renderSegment(day: EventDayOccupancy) {
    const { value, detail } = getDaySegmentText(day);

    return (
      <>
        <span className={styles.name}>{value}</span>
        <span className={styles.detail}>{detail}</span>
      </>
    );
  }

  return (
    <div className={styles.days} data-layout={isDesktop ? "cards" : "segments"} role="group" aria-label="Dia do evento">
      {days.map((day) => (
        <button
          key={day.id}
          type="button"
          className={styles.day}
          data-tone={getDayTone(day)}
          data-cancelled={getDayState(day) === DAY_STATES.CANCELLED || undefined}
          aria-pressed={day.id === selectedDayId}
          onClick={() => onSelect(day.id)}
        >
          {isDesktop ? renderCard(day) : renderSegment(day)}
        </button>
      ))}
    </div>
  );
}
