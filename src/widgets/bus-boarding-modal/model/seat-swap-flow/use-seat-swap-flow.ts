import { SEAT_TAKEN_CODE, useMovePassengerSeatMutation } from "@/features/move-passenger-seat";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import type { SeatPlace, SeatSwap } from "../boarding-state";

const GENERIC_ERROR = "Não foi possível trocar a poltrona. Tente novamente.";

interface SeatSwapFlowInput {
  swap: SeatSwap | null;
  eventDayId: string;
  onMoved: (busId: string) => void;
  onSeatTaken: (seat: SeatPlace) => void;
}

/** Confirma a troca e separa os desfechos: feita, poltrona ocupada por outra pessoa, ou recusada. */
export function useSeatSwapFlow({ swap, eventDayId, onMoved, onSeatTaken }: SeatSwapFlowInput) {
  const toast = useToast();
  const { mutate, isPending } = useMovePassengerSeatMutation();

  function confirm() {
    if (!swap?.target || isPending) return;

    const { passenger, target } = swap;

    mutate(
      {
        eventPassengerId: passenger.eventPassengerId,
        eventDayId,
        busId: target.busId,
        seatNumber: target.seatNumber,
      },
      {
        onSuccess: (result) => {
          if (result.success) {
            onMoved(result.data.busId);
            toast.success(
              `${passenger.name} está na poltrona ${result.data.seatNumber} do ônibus ${result.data.busNumber}`,
            );
            return;
          }

          if (result.code === SEAT_TAKEN_CODE) {
            onSeatTaken(target);
            return;
          }

          if (redirectOnAuthError(result)) return;

          toast.error(result.error);
        },
        onError: () => toast.error(GENERIC_ERROR),
      },
    );
  }

  return { confirm, isSaving: isPending };
}
