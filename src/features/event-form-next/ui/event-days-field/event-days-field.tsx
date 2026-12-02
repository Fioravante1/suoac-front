"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Plus, X } from "lucide-react";

import { EVENT_DAY_STATUSES, EVENT_TYPES, type EventType } from "@/entities/event";
import { formatWeekdayShort, pluralize } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { TextFieldNext } from "@/shared/ui/text-field-next";

import {
  canAddDay,
  canCancelDay,
  canEditDayDate,
  canEditDayTimes,
  canRemoveDay,
  type EventFormAccess,
  type EventFormDayValues,
  type EventFormValues,
} from "../../model";

import styles from "./event-days-field.module.css";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

type EventDaysFieldProps = Readonly<{
  days: readonly EventFormDayValues[];
  type: EventType;
  access: EventFormAccess;
  register: UseFormRegister<EventFormValues>;
  errors: FieldErrors<EventFormValues>;
  /** O erro da lista toda: o teto do tipo, a data repetida que a API recusou, o dia que não pôde sair. */
  listError?: string;
  isDisabled?: boolean;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onCancelDay: (index: number) => void;
}>;

function toTile(date: string): { weekday: string; day: string } {
  if (!DATE_REGEX.test(date)) return { weekday: "—", day: "—" };

  return { weekday: formatWeekdayShort(date), day: String(new Date(date).getUTCDate()) };
}

/**
 * Os dias de viagem do evento, uma linha por dia: data, saída e retorno. O dia ainda não salvo
 * tem tudo livre; o dia salvo mostra a data como leitura (a API só altera os horários) e, em
 * evento aberto, oferece "Cancelar dia" ao Coordenador do arranjo de ônibus no circuito.
 */
export function EventDaysField({
  days,
  type,
  access,
  register,
  errors,
  listError,
  isDisabled = false,
  onAdd,
  onRemove,
  onCancelDay,
}: EventDaysFieldProps) {
  const isAddAllowed = !isDisabled && canAddDay(access, type, days);
  const isAssembly = type === EVENT_TYPES.ASSEMBLY;
  const activeCount = days.filter((day) => day.status === EVENT_DAY_STATUSES.ACTIVE).length;

  return (
    <fieldset className={styles.root} disabled={isDisabled}>
      <legend className={styles.header}>
        <span className={styles.label}>Dias de viagem</span>
        <span className={styles.count}>
          {activeCount} {pluralize(activeCount, "dia")}
        </span>
      </legend>

      <ul className={styles.list}>
        {days.map((day, index) => {
          const tile = toTile(day.date);
          const isCancelled = day.status === EVENT_DAY_STATUSES.CANCELLED;
          const rowErrors = errors.days?.[index];
          const areTimesEditable = !isDisabled && !isCancelled && canEditDayTimes(access, day);
          const isDateEditable = !isDisabled && !isCancelled && canEditDayDate(day);
          const number = index + 1;

          return (
            <li key={day.id ?? `new-${index}`} className={styles.row} data-cancelled={isCancelled || undefined}>
              <span className={styles.tile} aria-hidden="true">
                <span className={styles.weekday}>{tile.weekday}</span>
                <span className={styles.dayNumber}>{tile.day}</span>
              </span>

              <div className={styles.fields}>
                <TextFieldNext
                  className={styles.dateField}
                  label="Data"
                  aria-label={`Data do dia ${number}`}
                  type="date"
                  disabled={!isDateEditable}
                  error={rowErrors?.date?.message}
                  {...register(`days.${index}.date`)}
                />
                <TextFieldNext
                  label="Saída"
                  aria-label={`Saída do dia ${number}`}
                  type="time"
                  disabled={!areTimesEditable}
                  error={rowErrors?.departureTime?.message}
                  {...register(`days.${index}.departureTime`)}
                />
                <TextFieldNext
                  label="Retorno"
                  aria-label={`Retorno do dia ${number}`}
                  type="time"
                  disabled={!areTimesEditable}
                  error={rowErrors?.returnTime?.message}
                  {...register(`days.${index}.returnTime`)}
                />
              </div>

              <div className={styles.actions}>
                {isCancelled && <span className={styles.cancelledBadge}>Cancelado</span>}
                {!isDisabled && canCancelDay(access, day) && (
                  <Button type="button" variant="ghost" size="small" onClick={() => onCancelDay(index)}>
                    Cancelar dia
                  </Button>
                )}
                {!isDisabled && canRemoveDay(access, day, days.length) && (
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Remover dia ${number}`}
                    onClick={() => onRemove(index)}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {listError && (
        <p className={styles.error} role="alert">
          {listError}
        </p>
      )}

      <button type="button" className={styles.add} disabled={!isAddAllowed} onClick={onAdd}>
        <Plus size={16} aria-hidden="true" />
        Adicionar dia
      </button>

      {isAssembly && access.mode === "create" && (
        <p className={styles.hint}>
          A assembleia de circuito tem um único dia. Para vários dias, escolha Congresso regional ou Outro.
        </p>
      )}
    </fieldset>
  );
}
