import { useRef, useState, type RefObject } from "react";

import { BUS_FILTERS, type EventOccupancy } from "@/entities/bus";
import { useIsPanelDesktop } from "@/shared/lib";

import { DAY_STATES, getDayState, getDayTitle, getOccupancyHint, useBusOccupancyState } from "../../model";
import { BusFilterBar } from "../bus-filter-bar";
import { BusStage } from "../bus-stage";
import { DaySelector } from "../day-selector";
import { DaySummary } from "../day-summary";
import { OccupancyEmptyState } from "../occupancy-empty-state";
import { OccupancyHeader } from "../occupancy-header";
import { WithoutSeatDialog } from "../without-seat-dialog";

import styles from "./event-occupancy.module.css";

/**
 * Abre o cadastro de ônibus no dia escolhido. O modal repassa `returnFocusRef` ao `ModalNext`: o
 * botão que o abriu some quando a lista fecha ou quando os ônibus novos dão lugar a todos.
 */
export type AddBusHandler = (dayId: string, returnFocusRef: RefObject<HTMLElement | null>) => void;

/** Abre o embarque do ônibus. `sectionRef` recebe o foco se o ônibus tiver saído do filtro ao fechar. */
export type SelectBusHandler = (busId: string, sectionRef: RefObject<HTMLElement | null>) => void;

type EventOccupancyDetailsProps = Readonly<{
  eventId: string;
  occupancy: EventOccupancy;
  titleId: string;
  /** O bloco inteiro: recebe o foco quando o botão usado sai da tela. */
  sectionRef: RefObject<HTMLElement | null>;
  canAddBus: boolean;
  onAddBus?: AddBusHandler;
  onSelectBus?: SelectBusHandler;
}>;

/**
 * A ocupação já carregada: os dias, as plantas e o resumo do dia escolhido. A largura decide qual
 * versão é montada, e não só mostrada: no celular são todos os ônibus do dia, com 46 poltronas
 * cada, e esconder uma das duas por CSS dobraria isso.
 */
export function EventOccupancyDetails({
  eventId,
  occupancy,
  titleId,
  sectionRef,
  canAddBus,
  onAddBus,
  onSelectBus,
}: EventOccupancyDetailsProps) {
  const isDesktop = useIsPanelDesktop();
  const state = useBusOccupancyState(occupancy.days);
  const [isListOpen, setIsListOpen] = useState(false);
  const allFilterRef = useRef<HTMLButtonElement>(null);
  const { selectedDay } = state;

  if (!selectedDay) {
    return (
      <>
        <OccupancyHeader titleId={titleId} />
        <p className={styles.withoutDays}>Este evento ainda não tem dias de viagem.</p>
      </>
    );
  }

  const isSingleDay = occupancy.days.length === 1;
  const hasBuses = getDayState(selectedDay) === DAY_STATES.WITH_BUSES;
  const hint = isDesktop || isSingleDay ? getOccupancyHint(selectedDay, isSingleDay) : undefined;
  const addBusToDay = onAddBus && (() => onAddBus(selectedDay.id, sectionRef));
  // No dia sem ônibus, o botão é o do painel que ocupa o lugar das plantas.
  const addBusFromHeader =
    canAddBus && hasBuses && onAddBus
      ? {
          dayTitle: getDayTitle(selectedDay),
          onAdd: (buttonRef: RefObject<HTMLElement | null>) => onAddBus(selectedDay.id, buttonRef),
        }
      : undefined;
  const selectBus = onSelectBus && ((busId: string) => onSelectBus(busId, sectionRef));
  const addBusFromList =
    onAddBus &&
    (() => {
      setIsListOpen(false);
      onAddBus(selectedDay.id, sectionRef);
    });

  // O botão que limpa o filtro some junto com o estado vazio.
  function clearFilter() {
    allFilterRef.current?.focus();
    state.selectFilter(BUS_FILTERS.ALL);
  }

  const summary = (
    <DaySummary
      day={selectedDay}
      isDesktop={isDesktop}
      canAddBus={canAddBus}
      onAddBus={addBusToDay}
      onShowWithoutSeat={() => setIsListOpen(true)}
    />
  );

  return (
    <>
      <OccupancyHeader
        titleId={titleId}
        hint={hint}
        hasLegend={isDesktop && hasBuses}
        hasBusesLink={!isDesktop && hasBuses}
        addBus={addBusFromHeader}
      />

      {!isSingleDay && (
        <DaySelector
          days={occupancy.days}
          selectedDayId={selectedDay.id}
          isDesktop={isDesktop}
          onSelect={state.selectDay}
        />
      )}

      {!hasBuses && (
        <OccupancyEmptyState day={selectedDay} isDesktop={isDesktop} canAddBus={canAddBus} onAddBus={addBusToDay} />
      )}

      {hasBuses && (
        <div className={styles.day}>
          {!isDesktop && summary}
          <div className={styles.buses}>
            <BusFilterBar
              buses={selectedDay.buses}
              filter={state.filter}
              onFilterChange={state.selectFilter}
              allFilterRef={allFilterRef}
              pagination={
                isDesktop ? { page: state.page, totalPages: state.totalPages, onPageChange: state.setPage } : undefined
              }
            />
            {/* A chave devolve o carrossel ao começo quando o dia ou o filtro muda. */}
            <BusStage
              key={`${selectedDay.id}-${state.filter}`}
              buses={isDesktop ? state.pageBuses : state.filteredBuses}
              isDesktop={isDesktop}
              isGoingBack={state.isGoingBack}
              onSelectBus={selectBus}
              onClearFilter={clearFilter}
            />
          </div>
          {isDesktop && summary}
        </div>
      )}

      {isListOpen && (
        <WithoutSeatDialog
          eventId={eventId}
          day={selectedDay}
          canAddBus={canAddBus}
          onAddBus={addBusFromList}
          onClose={() => setIsListOpen(false)}
        />
      )}
    </>
  );
}
