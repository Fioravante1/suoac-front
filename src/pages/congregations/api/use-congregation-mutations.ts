import {
  invalidateCongregationCreatedOrDeleted,
  invalidateCongregationUpdated,
  useMutation,
  useQueryClient,
} from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import type { CongregationFormValues } from "../model/congregation-form-schema";

import { createCongregationAction } from "./create-congregation-action";
import { deleteCongregationAction } from "./delete-congregation-action";
import { updateCongregationAction } from "./update-congregation-action";

interface CreateCongregationOptions {
  circuitId: string;
  onSaved: () => void;
}

/** Cadastra uma congregação. A recusa fica com quem chama: o formulário a mostra. */
export function useCreateCongregationMutation({ circuitId, onSaved }: CreateCongregationOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (values: CongregationFormValues) => createCongregationAction(circuitId, values),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidateCongregationCreatedOrDeleted(queryClient);
      onSaved();
      toast.success("Congregação cadastrada com sucesso.");
    },
  });
}

interface UpdateCongregationVariables {
  id: string;
  values: CongregationFormValues;
}

/** Edita uma congregação. A recusa fica com quem chama: o formulário a mostra. */
export function useUpdateCongregationMutation({ onSaved }: { onSaved: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: ({ id, values }: UpdateCongregationVariables) =>
      updateCongregationAction(id, { ...values, email: values.email || undefined }),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidateCongregationUpdated(queryClient);
      onSaved();
      toast.success("Congregação atualizada com sucesso.");
    },
  });
}

interface DeleteCongregationOptions {
  /** A API respondeu, aceitando ou recusando: a confirmação pode fechar. */
  onFinished: () => void;
}

/** Exclui uma congregação. A recusa vira toast, com a opção de tentar de novo. */
export function useDeleteCongregationMutation({ onFinished }: DeleteCongregationOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (congregationId: string) => deleteCongregationAction(congregationId),
    onSuccess: (result, congregationId) => {
      if (!result.success) {
        if (redirectOnAuthError(result)) return;

        onFinished();
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => mutation.mutate(congregationId) },
        });
        return;
      }

      onFinished();
      invalidateCongregationCreatedOrDeleted(queryClient);
      toast.success("Congregação excluída.");
    },
  });

  return mutation;
}
