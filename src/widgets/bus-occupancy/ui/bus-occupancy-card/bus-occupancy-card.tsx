"use client";

import { useId, useRef } from "react";

import { eventOccupancyOptions } from "@/entities/bus";
import { useQuery } from "@/shared/api";
import { PanelErrorState } from "@/shared/ui/panel-error-state";

import { EventOccupancyDetails, type AddBusHandler, type SelectBusHandler } from "../event-occupancy";
import { OccupancyHeader } from "../occupancy-header";
import { OccupancySkeleton } from "../occupancy-skeleton";

import styles from "./bus-occupancy-card.module.css";

type BusOccupancyCardProps = Readonly<{
  eventId: string;
  /** Se o evento ainda aceita ônibus. Sem isso, as ações de adicionar não aparecem. */
  canAddBus?: boolean;
  /** Abre o cadastro de ônibus com o dia já escolhido (SUC-149). Sem ela, a ação fica "Em breve". */
  onAddBus?: AddBusHandler;
  /** Abre o embarque do ônibus (SUC-150). Sem ela, a ação fica "Em breve". */
  onSelectBus?: SelectBusHandler;
}>;

/**
 * Ocupação dos ônibus da Visão geral, dia a dia e poltrona a poltrona. Só para os papéis do
 * circuito: a API nega a consulta aos da congregação.
 *
 * A falha da consulta fica dentro do bloco (`throwOnError: false`), sem derrubar a página, e uma
 * atualização que falha mantém à vista os números que já estavam na tela.
 */
export function BusOccupancyCard({ eventId, canAddBus = false, onAddBus, onSelectBus }: BusOccupancyCardProps) {
  const titleId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const { data, isError, refetch } = useQuery({ ...eventOccupancyOptions(eventId), throwOnError: false });
  const hasFailed = isError && !data;
  const isLoading = !data && !isError;

  // O botão some assim que a nova tentativa começa.
  function retry() {
    sectionRef.current?.focus();
    void refetch();
  }

  return (
    <section ref={sectionRef} tabIndex={-1} className={styles.card} aria-labelledby={titleId}>
      {!data && <OccupancyHeader titleId={titleId} />}
      {isLoading && <OccupancySkeleton />}
      {hasFailed && <PanelErrorState title="Não foi possível carregar a ocupação" onRetry={retry} />}
      {/* A chave recomeça no dia inicial, sem filtro e na primeira página, quando o evento muda. */}
      {data && (
        <EventOccupancyDetails
          key={eventId}
          eventId={eventId}
          occupancy={data}
          titleId={titleId}
          sectionRef={sectionRef}
          canAddBus={canAddBus}
          onAddBus={onAddBus}
          onSelectBus={onSelectBus}
        />
      )}
    </section>
  );
}
