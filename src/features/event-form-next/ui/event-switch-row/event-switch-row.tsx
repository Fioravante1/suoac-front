"use client";

import { useId } from "react";

import styles from "./event-switch-row.module.css";

type EventSwitchRowProps = Readonly<{
  label: string;
  description: string;
  isOn: boolean;
  /** Interruptor ativo: chamado ao alternar. Ausente quando o item ainda está em "Em breve". */
  onChange?: (next: boolean) => void;
  disabled?: boolean;
  isComingSoon?: boolean;
  /** Aviso de campo travado pelo status do evento. */
  hint?: string;
}>;

/** Uma linha de "Ônibus e congregações" com interruptor: interativo ou desabilitado com "Em breve". */
export function EventSwitchRow({
  label,
  description,
  isOn,
  onChange,
  disabled = false,
  isComingSoon = !onChange,
  hint,
}: EventSwitchRowProps) {
  const id = useId();
  const isDisabled = isComingSoon || disabled;

  return (
    <div className={styles.row}>
      <span className={styles.text}>
        <span id={`${id}-label`} className={styles.label}>
          {label}
        </span>
        <span id={`${id}-description`} className={styles.description}>
          {hint ?? description}
        </span>
      </span>
      {isComingSoon && <span className={styles.soon}>Em breve</span>}
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        disabled={isDisabled}
        onClick={() => onChange?.(!isOn)}
        className={styles.switch}
      >
        <span className={styles.knob} />
      </button>
    </div>
  );
}
