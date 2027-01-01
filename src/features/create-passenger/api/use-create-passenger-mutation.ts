import type { PassengerFormValues } from "@/entities/passenger";
import { invalidatePassengerCreatedOrDeleted, useMutation, useQueryClient } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";

import { createPassengerAction } from "./create-passenger-action";

interface CreatePassengerOptions {
  congregationId: string;
  onSaved: () => void;
}

/** Cadastra um passageiro. A recusa fica com quem chama: o formulário a mostra. */
export function useCreatePassengerMutation({ congregationId, onSaved }: CreatePassengerOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (values: PassengerFormValues) => createPassengerAction(congregationId, values),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidatePassengerCreatedOrDeleted(queryClient);
      onSaved();
      toast.success("Passageiro cadastrado com sucesso.");
    },
  });
}
