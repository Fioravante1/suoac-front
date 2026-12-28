import type { LucideIcon } from "lucide-react";

import styles from "./event-notice.module.css";

type EventNoticeProps = Readonly<{
  icon: LucideIcon;
  title: string;
  description: string;
  tone: "critical" | "neutral";
}>;

/** Faixa que explica por que a página não mostra o de sempre. */
export function EventNotice({ icon: Icon, title, description, tone }: EventNoticeProps) {
  return (
    <section className={styles.notice} data-tone={tone} aria-label={title}>
      <span className={styles.icon}>
        <Icon size={22} strokeWidth={2} aria-hidden="true" />
      </span>
      <div className={styles.text}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </div>
    </section>
  );
}
