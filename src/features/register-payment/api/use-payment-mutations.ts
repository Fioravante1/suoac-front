import { invalidatePaymentChanged, useMutation, useQueryClient } from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import type { CreatePaymentPayload } from "../model";

import { deletePaymentAction } from "./delete-payment-action";
import { registerPaymentAction } from "./register-payment-action";

interface PaymentTarget {
  eventId: string;
  eventPassengerId: string;
}

interface DeletePaymentOptions extends PaymentTarget {
  /** A API respondeu, aceitando ou recusando: a confirmação pode fechar. */
  onFinished: () => void;
}

/** Registra um pagamento. A recusa fica com quem chama: o formulário a mostra. */
export function useRegisterPaymentMutation({ eventId, eventPassengerId }: PaymentTarget) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    // Sem rede, o modo padrão guardaria o pagamento para depois; com `always`, ele falha na hora.
    networkMode: "always",
    mutationFn: (payload: CreatePaymentPayload) => registerPaymentAction(eventPassengerId, payload),
    onSuccess: (result) => {
      if (!result.success) return;

      invalidatePaymentChanged(queryClient, { eventId, eventPassengerId });
      toast.success("Pagamento registrado.");
    },
  });
}

/** Remove um pagamento. A recusa vira toast, com a opção de tentar de novo. */
export function useDeletePaymentMutation({ eventId, eventPassengerId, onFinished }: DeletePaymentOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (paymentId: string) => deletePaymentAction(paymentId),
    onSuccess: (result, paymentId) => {
      if (!result.success) {
        if (redirectOnAuthError(result)) return;

        onFinished();
        toast.error(result.error, {
          action: { label: "Tentar novamente", onClick: () => mutation.mutate(paymentId) },
        });
        return;
      }

      onFinished();
      invalidatePaymentChanged(queryClient, { eventId, eventPassengerId });
      toast.success("Pagamento removido.");
    },
  });

  return mutation;
}
