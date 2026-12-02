"use client";

import { useId, useRef, type KeyboardEvent } from "react";

import { EVENT_TYPES, EVENT_TYPE_VALUES, type EventType } from "@/entities/event";

import { isTypeNavigationKey, resolveTypeNavigation } from "../../model";

import styles from "./event-type-switch.module.css";

/** Os nomes que o desenho dá aos tipos no formulário (a lista do evento usa os nomes curtos). */
const TYPE_OPTIONS = [
  { value: EVENT_TYPES.ASSEMBLY, label: "Assembleia de circuito" },
  { value: EVENT_TYPES.REGIONAL_CONVENTION, label: "Congresso regional" },
  { value: EVENT_TYPES.OTHER, label: "Outro" },
] as const;

type EventTypeSwitchProps = Readonly<{
  value: EventType;
  onChange: (type: EventType) => void;
  /** A API não altera o tipo de um evento salvo: na edição ele só se lê. */
  disabled?: boolean;
  /**
   * Tipos que o teclado não escolhe: trocar para eles descartaria o que foi preenchido. As setas
   * passam por cima deles, e o clique, que é deliberado, segue podendo escolhê-los.
   */
  skippedByKeyboard?: readonly EventType[];
  error?: string;
}>;

/** O tipo do evento como um grupo de opções exclusivas, no formato do seletor do `v3`. */
export function EventTypeSwitch({ value, onChange, disabled = false, skippedByKeyboard, error }: EventTypeSwitchProps) {
  const groupId = useId();
  const hintId = `${groupId}-hint`;
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /** Padrão ARIA do grupo de opções: uma parada de Tab, e as setas movem a escolha junto com o foco. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled || !isTypeNavigationKey(event.key)) return;

    event.preventDefault();

    const target = resolveTypeNavigation(EVENT_TYPE_VALUES, value, event.key, skippedByKeyboard);

    if (!target) return;

    onChange(target);
    optionRefs.current[TYPE_OPTIONS.findIndex((option) => option.value === target)]?.focus();
  }

  return (
    <div className={styles.root}>
      <div
        className={styles.group}
        role="radiogroup"
        aria-label="Tipo de evento"
        aria-describedby={disabled ? hintId : undefined}
        onKeyDown={handleKeyDown}
      >
        {TYPE_OPTIONS.map((option, index) => (
          <button
            key={option.value}
            ref={(node) => {
              optionRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            tabIndex={option.value === value ? 0 : -1}
            disabled={disabled}
            className={styles.option}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {disabled && (
        <span id={hintId} className={styles.hint}>
          O tipo não muda depois de salvo.
        </span>
      )}
      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
