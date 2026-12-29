import { type ChangeEvent, useId } from "react";
import { Minus, Plus } from "lucide-react";

import { BUS_DEFAULT_CAPACITY } from "@/entities/bus";

import { ADD_BUSES_ERRORS, BUSES_PER_DAY, isValidQuantity } from "../../model";

import styles from "./bus-quantity-field.module.css";

type BusQuantityFieldProps = Readonly<{
  /** `null` com o campo vazio, enquanto a pessoa digita. */
  quantity: number | null;
  isDisabled: boolean;
  onChange: (quantity: number | null) => void;
}>;

/** Quantos ônibus por dia: digitados ou pelos botões. Fora do limite, avisa em vez de corrigir sozinho. */
export function BusQuantityField({ quantity, isDisabled, onChange }: BusQuantityFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const current = quantity ?? 0;
  const isOutOfRange = quantity !== null && !isValidQuantity(quantity);

  function handleType(event: ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, "");

    onChange(digits === "" ? null : Number(digits));
  }

  function handleBlur() {
    if (quantity === null) onChange(BUSES_PER_DAY.MIN);
  }

  return (
    <div className={styles.field}>
      <div className={styles.text}>
        <label htmlFor={inputId} className={styles.label}>
          Quantidade
        </label>
        <output id={hintId} htmlFor={inputId} className={styles.hint} data-error={isOutOfRange || undefined}>
          {isOutOfRange ? ADD_BUSES_ERRORS.QUANTITY_OUT_OF_RANGE : `+${current * BUS_DEFAULT_CAPACITY} lugares por dia`}
        </output>
      </div>
      <div className={styles.stepper}>
        <button
          type="button"
          aria-label="Diminuir a quantidade"
          onClick={() => onChange(Math.min(current - 1, BUSES_PER_DAY.MAX))}
          disabled={isDisabled || current <= BUSES_PER_DAY.MIN}
        >
          <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          className={styles.input}
          value={quantity ?? ""}
          disabled={isDisabled}
          aria-describedby={hintId}
          aria-invalid={isOutOfRange || undefined}
          onChange={handleType}
          onClick={(event) => event.currentTarget.select()}
          onBlur={handleBlur}
        />
        <button
          type="button"
          aria-label="Aumentar a quantidade"
          onClick={() => onChange(current + 1)}
          disabled={isDisabled || current >= BUSES_PER_DAY.MAX}
        >
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
