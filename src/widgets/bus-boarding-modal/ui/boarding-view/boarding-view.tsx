import { useEffect, useRef, type CSSProperties } from "react";

import {
  countFreeSeats,
  isCancelledDay,
  type BusBoarding,
  type BusOccupancy,
  type EventDayOccupancy,
} from "@/entities/bus";
import { EVENT_STATUSES, type Event } from "@/entities/event";
import type { UserRole } from "@/shared/auth";
import { getFocusedElement, useIsPanelDesktop } from "@/shared/lib";

import {
  BOARDING_TABS,
  buildBoardingSeats,
  countOpenPayments,
  focusFirst,
  getTripText,
  usePassengerPayment,
  type BoardingSeat,
  type BoardingStateApi,
} from "../../model";
import { BoardingHeader } from "../boarding-header";
import { PaymentLegend, SwapLegend } from "../boarding-legend";
import { BoardingPayment } from "../boarding-payment";
import { BoardingSkeleton } from "../boarding-skeleton";
import { BusPlan } from "../bus-plan";
import { PassengerCard } from "../passenger-card";
import { PassengerList } from "../passenger-list";
import { SwapConfirmation } from "../swap-confirmation";
import { SwapHeader } from "../swap-header";
import { SwapNotice } from "../swap-notice";

import styles from "./boarding-view.module.css";

const TABS = [
  { value: BOARDING_TABS.PLAN, label: "Planta" },
  { value: BOARDING_TABS.PASSENGERS, label: "Passageiros" },
] as const;

type BoardingViewProps = Readonly<{
  event: Event;
  userRole: UserRole;
  days: readonly EventDayOccupancy[];
  day: EventDayOccupancy;
  bus: BusOccupancy;
  /** Ausente enquanto os passageiros do ônibus carregam: o cabeçalho já aparece. */
  boarding: BusBoarding | undefined;
  state: BoardingStateApi;
  /** A troca foi enviada, e a resposta não chegou. */
  isSaving: boolean;
  onConfirmSwap: () => void;
  onClose: () => void;
}>;

function canSwapSeats(event: Event, day: EventDayOccupancy): boolean {
  const isEventRunning = event.status === EVENT_STATUSES.OPEN || event.status === EVENT_STATUSES.CLOSED;

  return isEventRunning && !isCancelledDay(day);
}

/**
 * O embarque já carregado. Planta, painel de ações e lista são os mesmos nas três larguras, e o CSS
 * os arruma: no celular a planta e a lista viram abas e o painel, um sheet na base da tela.
 */
export function BoardingView({
  event,
  userRole,
  days,
  day,
  bus,
  boarding,
  state,
  isSaving,
  onConfirmSwap,
  onClose,
}: BoardingViewProps) {
  const isDesktop = useIsPanelDesktop();
  const dockRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const { swap, selectedId } = state;

  const passengers = boarding?.passengers ?? [];
  const selected = swap ? undefined : passengers.find((passenger) => passenger.eventPassengerId === selectedId);
  const payment = usePassengerPayment(selected?.eventPassengerId ?? null);
  const seats = boarding ? buildBoardingSeats(boarding, selectedId, swap) : [];
  const busesWithFreeSeat = day.buses
    .filter((dayBus) => countFreeSeats(dayBus) > 0)
    .toSorted((a, b) => a.number - b.number);
  const activeSeatNumber = seats.find((seat) => seat.isSelected)?.number;
  const verb = isDesktop ? "Clique" : "Toque";
  const isChoosing = swap !== null && !swap.target && !swap.lostSeat;
  const hasSheet = Boolean(selected) || swap !== null;

  // Quem escolhe um nome no fim da lista precisa ver a ficha; no celular, a poltrona sai de baixo dela.
  useEffect(() => {
    if (activeSeatNumber === undefined) return;

    planRef.current
      ?.querySelector<HTMLElement>(`[data-seat="${activeSeatNumber}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
    dockRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [activeSeatNumber]);

  // A troca acaba por botão, pelo `Esc` ou pela confirmação, e o que tinha o foco some em todos eles.
  const isSwapping = swap !== null;
  useEffect(() => {
    if (!isSwapping) return;

    const dock = dockRef.current;

    return () => dock?.focus({ preventScroll: true });
  }, [isSwapping]);

  // Com a poltrona perdida, o botão de confirmar some e o aviso toma o lugar dele.
  const lostSeat = swap?.lostSeat ?? null;
  useEffect(() => {
    if (lostSeat) dockRef.current?.focus({ preventScroll: true });
  }, [lostSeat]);

  /** O botão acionado some junto com o conteúdo do painel: o foco fica no painel, e não no vazio. */
  function focusDock() {
    dockRef.current?.focus({ preventScroll: true });
  }

  function selectPassenger(id: string) {
    openerRef.current = getFocusedElement();
    state.togglePassenger(id);
  }

  function closeCard() {
    const seat = planRef.current?.querySelector<HTMLElement>(`[data-seat="${activeSeatNumber}"]`);

    state.clearSelection();
    // Depois de uma troca, a poltrona por onde a ficha abriu está vazia: vale a de agora.
    focusFirst(openerRef.current, seat, dockRef.current);
  }

  function selectSeat(seat: BoardingSeat) {
    if (swap) {
      state.chooseTarget({ busId: bus.id, busNumber: bus.number, seatNumber: seat.number });
      return;
    }

    if (seat.passengerId) selectPassenger(seat.passengerId);
  }

  function startSwap() {
    if (!selected) return;

    const firstBus = countFreeSeats(bus) > 0 ? bus : busesWithFreeSeat[0];

    if (!firstBus) return;

    state.startSwap({
      passenger: selected,
      origin: { busId: bus.id, busNumber: bus.number, seatNumber: selected.seatNumber },
      busId: firstBus.id,
    });
  }

  function chooseAnother() {
    state.clearTarget();
    focusDock();
  }

  return (
    <div
      className={styles.view}
      data-tab={state.tab}
      style={{ "--sheet-clearance": hasSheet ? "230px" : undefined } as CSSProperties}
    >
      {swap && (
        <SwapHeader
          swap={swap}
          date={day.date}
          buses={busesWithFreeSeat}
          currentBusId={bus.id}
          isLocked={isSaving}
          onOpenBus={state.browseSwapBus}
          onCancel={state.cancelSwap}
          onClose={onClose}
        />
      )}
      {!swap && (
        <BoardingHeader
          day={day}
          bus={bus}
          openPayments={boarding ? countOpenPayments(passengers) : null}
          onClose={onClose}
          onOpenBus={state.openBus}
        />
      )}

      {!swap && (
        <div className={styles.tabs} role="group" aria-label="O que mostrar">
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={styles.tab}
              aria-pressed={state.tab === value}
              onClick={() => state.selectTab(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {!boarding && <BoardingSkeleton />}

      {boarding && (
        <div ref={planRef} className={styles.plan}>
          <div className={styles.compactLegend}>
            {swap && <SwapLegend />}
            {!swap && <PaymentLegend />}
          </div>
          <BusPlan
            key={bus.id}
            label={`Planta do ônibus ${bus.number}`}
            seats={seats}
            isLocked={isSaving}
            onSelect={selectSeat}
          />
        </div>
      )}

      <div ref={dockRef} className={styles.dock} data-empty={!hasSheet || undefined} tabIndex={-1}>
        {boarding && !swap && !selected && (
          <div className={styles.hint}>
            <p className={styles.hintText}>{verb} numa poltrona para ver o passageiro</p>
            <PaymentLegend />
          </div>
        )}
        {selected && (
          <div className={styles.card}>
            <PassengerCard
              passenger={selected}
              tripText={getTripText(selected.eventDayIds, days)}
              canSwap={canSwapSeats(event, day)}
              isDayFull={busesWithFreeSeat.length === 0}
              canRegisterPayment={event.status === EVENT_STATUSES.OPEN}
              isOpeningPayment={payment.isOpening}
              onSwap={startSwap}
              onRegisterPayment={() => void payment.open(selected.eventPassengerId)}
              onClose={closeCard}
            />
          </div>
        )}
        {isChoosing && (
          <div className={styles.hint}>
            <p role="status" className={styles.prompt}>
              {verb} numa poltrona livre
            </p>
            <div className={styles.wideLegend}>
              <SwapLegend />
            </div>
          </div>
        )}
        {swap?.lostSeat && (
          <SwapNotice
            passengerName={swap.passenger.name}
            seatNumber={swap.origin.seatNumber}
            lostSeat={swap.lostSeat}
          />
        )}
        {swap?.target && (
          <div className={styles.card}>
            <SwapConfirmation
              origin={swap.origin}
              target={swap.target}
              date={day.date}
              isSaving={isSaving}
              onChooseAnother={chooseAnother}
              onConfirm={onConfirmSwap}
            />
          </div>
        )}
      </div>

      {boarding && !swap && (
        <div className={styles.passengers}>
          <PassengerList passengers={passengers} selectedId={selectedId} onSelect={selectPassenger} />
        </div>
      )}

      {payment.eventPassenger && (
        <BoardingPayment
          event={event}
          eventPassenger={payment.eventPassenger}
          userRole={userRole}
          fallbackFocusRef={dockRef}
          onClose={payment.close}
        />
      )}
    </div>
  );
}
