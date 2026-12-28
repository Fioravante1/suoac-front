"use client";

import { useState, type RefObject } from "react";

import type { EventDayOccupancy } from "@/entities/bus";
import { canAddEventBuses, type Event } from "@/entities/event";
import { AddBusesModal } from "@/features/event/add-buses";
import type { UserRole } from "@/shared/auth";
import { BusBoardingModal } from "@/widgets/bus-boarding-modal";
import { BusOccupancyCard, WithoutSeatDialog } from "@/widgets/bus-occupancy";

import { AttentionCard } from "../attention-card";
import { BusTrackingCard } from "../bus-tracking-card";
import { OverviewKpis } from "../overview-kpis";
import { PaymentRankingCard } from "../payment-ranking-card";

import styles from "./circuit-overview.module.css";

interface AddBusesRequest {
  /** Sem dia, o cadastro abre com todos marcados. */
  dayId?: string;
  returnFocusRef: RefObject<HTMLElement | null>;
}

interface WithoutSeatRequest {
  day: EventDayOccupancy;
  returnFocusRef: RefObject<HTMLElement | null>;
}

interface BoardingRequest {
  busId: string;
  /** O botão usado. Some se o ônibus sair do filtro com a tela de embarque aberta. */
  opener: Element | null;
  sectionRef: RefObject<HTMLElement | null>;
}

type CircuitOverviewProps = Readonly<{ event: Event; userRole: UserRole }>;

/** Os blocos de um evento. Cada um busca, carrega e falha sozinho. */
export function CircuitOverview({ event, userRole }: CircuitOverviewProps) {
  const [addBusesRequest, setAddBusesRequest] = useState<AddBusesRequest | null>(null);
  const [withoutSeatRequest, setWithoutSeatRequest] = useState<WithoutSeatRequest | null>(null);
  const [boardingRequest, setBoardingRequest] = useState<BoardingRequest | null>(null);
  const canAddBus = canAddEventBuses(event.status);

  function openAddBuses(dayId: string | undefined, returnFocusRef: RefObject<HTMLElement | null>) {
    setAddBusesRequest({ dayId, returnFocusRef });
  }

  function addBusFromList({ day, returnFocusRef }: WithoutSeatRequest) {
    setWithoutSeatRequest(null);
    openAddBuses(day.id, returnFocusRef);
  }

  function openBoarding(busId: string, sectionRef: RefObject<HTMLElement | null>) {
    setBoardingRequest({ busId, opener: document.activeElement, sectionRef });
  }

  // O modal devolve o foco ao botão que o abriu; se ele já saiu da tela, o foco vai para o bloco.
  function closeBoarding({ opener, sectionRef }: BoardingRequest) {
    if (!opener?.isConnected) sectionRef.current?.focus();
    setBoardingRequest(null);
  }

  return (
    <>
      <OverviewKpis event={event} />

      <div className={styles.blocks}>
        <div className={styles.occupancy}>
          <BusOccupancyCard
            eventId={event.id}
            canAddBus={canAddBus}
            onAddBus={openAddBuses}
            onSelectBus={openBoarding}
          />
        </div>
        <div className={styles.side}>
          <AttentionCard
            event={event}
            canAddBus={canAddBus}
            onAddBus={openAddBuses}
            onShowWithoutSeat={(day, returnFocusRef) => setWithoutSeatRequest({ day, returnFocusRef })}
          />
          <BusTrackingCard />
        </div>
        <div className={styles.ranking}>
          <PaymentRankingCard eventId={event.id} />
        </div>
      </div>

      {withoutSeatRequest && (
        <WithoutSeatDialog
          eventId={event.id}
          day={withoutSeatRequest.day}
          canAddBus={canAddBus}
          onAddBus={() => addBusFromList(withoutSeatRequest)}
          onClose={() => setWithoutSeatRequest(null)}
        />
      )}

      {boardingRequest && (
        <BusBoardingModal
          event={event}
          initialBusId={boardingRequest.busId}
          userRole={userRole}
          onClose={() => closeBoarding(boardingRequest)}
        />
      )}

      <AddBusesModal
        eventId={event.id}
        open={addBusesRequest !== null}
        initialDayId={addBusesRequest?.dayId}
        returnFocusRef={addBusesRequest?.returnFocusRef}
        onClose={() => setAddBusesRequest(null)}
      />
    </>
  );
}
