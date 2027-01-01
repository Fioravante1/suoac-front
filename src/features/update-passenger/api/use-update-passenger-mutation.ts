import type { PassengerFormValues } from "@/entities/passenger";
import { invalidatePassengerUpdated, useMutation, useQueryClient } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";

import { updatePassengerAction } from "./update-passenger-action";

interface UpdatePassengerVariables {
  id: string;
  values: PassengerFormValues;
}

/** Edita um passageiro. A recusa fica com quem chama: o formulário a mostra. */
export function useUpdatePassengerMutation({ onSaved }: { onSaved: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: ({ id, values }: UpdatePassengerVariables) => updatePassengerAction(id, values),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidatePassengerUpdated(queryClient);
      onSaved();
      toast.success("Passageiro atualizado com sucesso.");
    },
  });
}
