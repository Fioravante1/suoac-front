"use client";

import { DEFAULT_SEATS_PER_BUS } from "../../model";
import { EventStepperRow } from "../event-stepper-row";
import { EventSwitchRow } from "../event-switch-row";

import styles from "./event-options-field.module.css";

/**
 * Os quatro controles de "Ônibus e congregações" do desenho. A API de ônibus (SUC-98, SUC-102) e a
 * de congregações e avisos (SUC-11, SUC-13) ainda não existem: entram desabilitados, com "Em breve",
 * e nada do que mostram é enviado.
 */
export function EventOptionsField() {
  return (
    <section className={styles.root} aria-label="Ônibus e congregações">
      <EventStepperRow label="Ônibus por dia" description="Pode ajustar cada dia depois" value="—" isFirst />
      <EventStepperRow
        label="Lugares por ônibus"
        description="Padrão para novos ônibus"
        value={String(DEFAULT_SEATS_PER_BUS)}
      />
      <EventSwitchRow label="Todas as congregações participam" description="Desligue para escolher quais" isOn />
      <EventSwitchRow label="Avisar coordenadores ao publicar" description="E-mail e notificação no app" isOn />
    </section>
  );
}
