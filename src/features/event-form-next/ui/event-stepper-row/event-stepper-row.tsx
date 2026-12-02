"use client";

import { useId } from "react";

import styles from "./event-stepper-row.module.css";

type EventStepperRowProps = Readonly<{
  label: string;
  description: string;
  value: string;
  /** A primeira linha da lista não leva a divisória de cima. */
  isFirst?: boolean;
}>;

/** Uma linha de "Ônibus e congregações" com contador: desabilitada, com "Em breve", até a API existir. */
export function EventStepperRow({ label, description, value, isFirst = false }: EventStepperRowProps) {
  const id = useId();

  return (
    <div className={styles.row} data-first={isFirst || undefined}>
      <span className={styles.text}>
        <span id={`${id}-label`} className={styles.label}>
          {label}
        </span>
        <span id={`${id}-description`} className={styles.description}>
          {description}
        </span>
      </span>
      <span className={styles.soon}>Em breve</span>
      <span
        className={styles.stepper}
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
      >
        <button type="button" className={styles.stepButton} disabled aria-label={`Diminuir ${label.toLowerCase()}`}>
          −
        </button>
        <span className={styles.value}>{value}</span>
        <button type="button" className={styles.stepButton} disabled aria-label={`Aumentar ${label.toLowerCase()}`}>
          +
        </button>
      </span>
    </div>
  );
}
