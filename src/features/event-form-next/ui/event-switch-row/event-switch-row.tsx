"use client";

import { useId } from "react";

import styles from "./event-switch-row.module.css";

type EventSwitchRowProps = Readonly<{ label: string; description: string; isOn: boolean }>;

/** Uma linha de "Ônibus e congregações" com interruptor: desabilitada, com "Em breve", até a API existir. */
export function EventSwitchRow({ label, description, isOn }: EventSwitchRowProps) {
  const id = useId();

  return (
    <div className={styles.row}>
      <span className={styles.text}>
        <span id={`${id}-label`} className={styles.label}>
          {label}
        </span>
        <span id={`${id}-description`} className={styles.description}>
          {description}
        </span>
      </span>
      <span className={styles.soon}>Em breve</span>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        disabled
        className={styles.switch}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}
