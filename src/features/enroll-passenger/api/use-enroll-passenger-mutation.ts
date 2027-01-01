import { invalidateEnrollmentChanged, useMutation, useQueryClient } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";

import type { EnrollPassengerPayload } from "../model";

import { enrollPassengerAction } from "./enroll-passenger-action";

/**
 * Inscreve um passageiro no evento e recarrega o que a inscrição muda. As três telas que abrem o
 * `EnrollPassengerModal` (detalhe do evento, lista de eventos e resumo do painel novo) usam esta,
 * para as invalidações não divergirem de uma para outra.
 */
export function useEnrollPassengerMutation(eventId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (payload: EnrollPassengerPayload) => enrollPassengerAction(eventId, payload),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidateEnrollmentChanged(queryClient, eventId);
      toast.success("Passageiro inscrito com sucesso.");
    },
  });
}
