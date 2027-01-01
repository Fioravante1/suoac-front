import { invalidatePassengerCreatedOrDeleted, useMutation, useQueryClient } from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import { deletePassengerAction } from "./delete-passenger-action";

interface DeletePassengerOptions {
  /** A API respondeu, aceitando ou recusando: a confirmação pode fechar. */
  onFinished: () => void;
}

/** Exclui um passageiro. A recusa vira toast, com a opção de tentar de novo. */
export function useDeletePassengerMutation({ onFinished }: DeletePassengerOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (passengerId: string) => deletePassengerAction(passengerId),
    onSuccess: (result, passengerId) => {
      if (!result.success) {
        if (redirectOnAuthError(result)) return;

        onFinished();
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => mutation.mutate(passengerId) },
        });
        return;
      }

      onFinished();
      invalidatePassengerCreatedOrDeleted(queryClient);
      toast.success("Passageiro excluído.");
    },
  });

  return mutation;
}
