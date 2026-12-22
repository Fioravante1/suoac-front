"use client";

import { AlertCircle } from "lucide-react";

import type { Congregation } from "@/entities/congregation";

import { DEFAULT_SEATS_PER_BUS } from "../../model";
import { EventCongregationsField } from "../event-congregations-field";
import { EventStepperRow } from "../event-stepper-row";
import { EventSwitchRow } from "../event-switch-row";

import styles from "./event-options-field.module.css";

type EventOptionsFieldProps = Readonly<{
  allCongregations: boolean;
  congregations: readonly Congregation[];
  selectedCongregationIds: readonly string[];
  enrolledByCongregation: Readonly<Record<string, number>>;
  eventTitle?: string;
  isCongregationsLoading: boolean;
  isCongregationsError: boolean;
  onRetryCongregations: () => void;
  onToggleAllCongregations: (nextAll: boolean) => void;
  onChangeCongregationIds: (nextIds: string[]) => void;
  isCongregationsLocked?: boolean;
  congregationsLockHint?: string;
  isBusy?: boolean;
  congregationsError?: string;
}>;

/**
 * Os quatro controles de "Ônibus e congregações" do desenho. Ônibus e avisos automáticos seguem
 * desabilitados com "Em breve" até as respectivas fatias; a escolha das congregações participantes
 * já grava no evento (SUC-141).
 */
export function EventOptionsField({
  allCongregations,
  congregations,
  selectedCongregationIds,
  enrolledByCongregation,
  eventTitle,
  isCongregationsLoading,
  isCongregationsError,
  onRetryCongregations,
  onToggleAllCongregations,
  onChangeCongregationIds,
  isCongregationsLocked = false,
  congregationsLockHint,
  isBusy = false,
  congregationsError,
}: EventOptionsFieldProps) {
  const isDisabled = isBusy || isCongregationsLocked;

  return (
    <section className={styles.root} aria-label="Ônibus e congregações">
      <EventStepperRow label="Ônibus por dia" description="Pode ajustar cada dia depois" value="—" isFirst />
      <EventStepperRow
        label="Lugares por ônibus"
        description="Padrão para novos ônibus"
        value={String(DEFAULT_SEATS_PER_BUS)}
      />
      <EventSwitchRow
        label="Todas as congregações participam"
        description={allCongregations ? "Desligue para escolher quais" : "Só as escolhidas participam"}
        isOn={allCongregations}
        onChange={onToggleAllCongregations}
        disabled={isDisabled}
        hint={congregationsLockHint}
      />
      {allCongregations && congregationsError && (
        <p role="alert" className={styles.error}>
          <AlertCircle size={16} strokeWidth={2} aria-hidden="true" className={styles.errorIcon} />
          <span>{congregationsError}</span>
        </p>
      )}
      {!allCongregations && (
        <EventCongregationsField
          congregations={congregations}
          selectedIds={selectedCongregationIds}
          enrolledByCongregation={enrolledByCongregation}
          eventTitle={eventTitle}
          isLoading={isCongregationsLoading}
          isError={isCongregationsError}
          onRetry={onRetryCongregations}
          onChange={onChangeCongregationIds}
          disabled={isDisabled}
          isBusy={isBusy}
          error={congregationsError}
        />
      )}
      <EventSwitchRow
        label="Avisar coordenadores ao publicar"
        description="E-mail e notificação no app, só para as congregações que participam"
        isOn
      />
    </section>
  );
}
