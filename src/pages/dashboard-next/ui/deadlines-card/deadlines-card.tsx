import { useEventToday, type Event } from "@/entities/event";
import { formatMonthName } from "@/shared/lib";

import { getEventDeadlines } from "../../model";
import { OverviewCard } from "../overview-card";

import styles from "./deadlines-card.module.css";

type DeadlinesCardProps = Readonly<{ event: Event }>;

/** Até quando inscrever e pagar, e quando sai o primeiro ônibus. */
export function DeadlinesCard({ event }: DeadlinesCardProps) {
  const today = useEventToday();

  return (
    <OverviewCard title="Prazos">
      <ul className={styles.list}>
        {getEventDeadlines(event, today).map(({ id, title, detail, date, tone }) => (
          <li key={id} className={styles.row} data-tone={tone}>
            <time dateTime={date} className={styles.tile}>
              <span className={styles.day}>{date.slice(8, 10)}</span>
              <span className={styles.month}>{formatMonthName(date).slice(0, 3)}</span>
            </time>
            <span className={styles.text}>
              <span className={styles.title}>{title}</span>
              <span className={styles.detail}>{detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </OverviewCard>
  );
}
