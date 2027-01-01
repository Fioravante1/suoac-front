import { invalidateRefundChanged, useMutation, useQueryClient, type ActionFailure } from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import type { CreateRefundPayload } from "../../model";
import { deleteRefundAction } from "../delete-refund-action";
import { registerRefundAction } from "../register-refund-action";

const DELETE_FAILURE_MESSAGE = "Não foi possível estornar a devolução.";

interface RegisterRefundOptions {
  onRegistered: (payload: CreateRefundPayload) => void;
  /** A recusa da API ou, sem resposta, o texto do erro. O formulário a mostra. */
  onFailure: (failure: ActionFailure | string | null) => void;
}

/** Registra uma devolução à congregação. */
export function useRegisterRefundMutation(eventId: string, { onRegistered, onFailure }: RegisterRefundOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (payload: CreateRefundPayload) => registerRefundAction(eventId, payload),
    onSuccess: (result, payload) => {
      if (!result.success) {
        onFailure(result);
        return;
      }

      invalidateRefundChanged(queryClient);
      toast.success("Devolução registrada.");
      onRegistered(payload);
    },
    onError: (error) => onFailure(error instanceof Error ? error.message : null),
  });
}

/** Estorna uma devolução. A recusa vira toast, e a confirmação continua aberta. */
export function useDeleteRefundMutation({ onDeleted }: { onDeleted: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (refundId: string) => deleteRefundAction(refundId),
    onSuccess: (result) => {
      if (!result.success) {
        if (redirectOnAuthError(result)) return;

        toast.error(result.error);
        return;
      }

      onDeleted();
      invalidateRefundChanged(queryClient);
      toast.success("Devolução estornada.");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : DELETE_FAILURE_MESSAGE),
  });
}
