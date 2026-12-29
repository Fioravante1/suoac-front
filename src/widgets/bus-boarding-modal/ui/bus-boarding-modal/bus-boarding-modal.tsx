"use client";

import type { RefObject } from "react";

import { busPassengersOptions, eventOccupancyOptions } from "@/entities/bus";
import type { Event } from "@/entities/event";
import { useQuery } from "@/shared/api";
import type { UserRole } from "@/shared/auth";
import { ModalNext } from "@/shared/ui/modal-next";

import { getDayTitle, syncDayWithBoarding, useBoardingState, useSeatSwapFlow, type StartSwapInput } from "../../model";
import { BoardingErrorState } from "../boarding-error-state";
import { BoardingSkeleton } from "../boarding-skeleton";
import { BoardingView } from "../boarding-view";

type BusBoardingModalProps = Readonly<{
  event: Event;
  /** O ônibus que abre. Dali a pessoa anda pelos outros do mesmo dia. */
  initialBusId: string;
  userRole: UserRole;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * O embarque de um ônibus: quem está em cada poltrona, quem ainda deve e a troca de poltrona. Só os
 * papéis do circuito têm acesso às consultas. Montado apenas enquanto aberto.
 */
export function BusBoardingModal({ event, initialBusId, userRole, onClose, returnFocusRef }: BusBoardingModalProps) {
  const state = useBoardingState(initialBusId);
  const occupancy = useQuery({ ...eventOccupancyOptions(event.id), refetchOnMount: "always", throwOnError: false });
  const boarding = useQuery({ ...busPassengersOptions(state.busId), throwOnError: false });

  const days = occupancy.data?.days ?? [];
  const occupancyDay = days.find(({ buses }) => buses.some(({ id }) => id === state.busId));
  const day = occupancyDay && syncDayWithBoarding(occupancyDay, boarding.data);
  const bus = day?.buses.find(({ id }) => id === state.busId);
  const hasMissingBus = occupancy.isSuccess && !bus;
  const hasFailed = hasMissingBus || (occupancy.isError && !occupancy.data) || (boarding.isError && !boarding.data);
  const isLoadingBus = !hasFailed && !bus;

  const { confirm, isSaving } = useSeatSwapFlow({
    swap: state.swap,
    eventDayId: day?.id ?? "",
    onMoved: state.finishSwap,
    onSeatTaken: state.loseTarget,
  });

  // A troca oferece os ônibus com lugar pela ocupação do evento, que envelhece com a tela aberta.
  function openBus(busId: string) {
    state.openBus(busId);
    void occupancy.refetch();
  }

  function startSwap(input: StartSwapInput) {
    state.startSwap(input);
    void occupancy.refetch();
  }

  function retry() {
    void occupancy.refetch();
    void boarding.refetch();
  }

  // O `Esc` no meio da troca desiste dela, e não da tela inteira. Já enviada, não há do que desistir.
  function handleDismiss() {
    if (isSaving) return;

    if (state.swap) {
      state.cancelSwap();
      return;
    }

    onClose();
  }

  return (
    <ModalNext
      open
      variant="full"
      chrome="none"
      title={day && bus ? `Ônibus ${bus.number}, ${getDayTitle(day.date)}` : "Embarque do ônibus"}
      onClose={handleDismiss}
      returnFocusRef={returnFocusRef}
    >
      {hasFailed && <BoardingErrorState onRetry={retry} onClose={onClose} />}
      {isLoadingBus && <BoardingSkeleton />}
      {!hasFailed && day && bus && (
        <BoardingView
          event={event}
          userRole={userRole}
          days={days}
          day={day}
          bus={bus}
          boarding={boarding.data}
          state={{ ...state, openBus, startSwap }}
          isSaving={isSaving}
          onConfirmSwap={confirm}
          onClose={onClose}
        />
      )}
    </ModalNext>
  );
}
