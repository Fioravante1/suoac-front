import { queryKeys, useMutation, useQueryClient } from "@/shared/api";

import type { MoveSeatInput } from "../model";

import { movePassengerSeatAction } from "./move-passenger-seat-action";

/**
 * Troca a poltrona e recarrega as plantas, tanto no sucesso quanto na recusa: se alguém ocupou o
 * lugar antes, a planta que está na tela ficou velha. A troca só termina depois da recarga, para a
 * tela não mostrar o passageiro na poltrona antiga ao lado do aviso de que ele mudou.
 */
export function useMovePassengerSeatMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MoveSeatInput) => movePassengerSeatAction(input),
    onSuccess: async (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.eventPassengers.all });
        void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      }

      await queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
    },
  });
}
