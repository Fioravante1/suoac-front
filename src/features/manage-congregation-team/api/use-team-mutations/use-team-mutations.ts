import {
  invalidateCongregationTeamChanged,
  useMutation,
  useQueryClient,
  type ActionFailure,
  type ActionResult,
} from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import type { PromoteAssistantPayload } from "../../model";
import { promoteAssistantAction } from "../promote-assistant-action";
import { removeAssistantAction } from "../remove-assistant-action";
import { resendAssistantInvitationAction } from "../resend-assistant-invitation-action";
import { revokeAssistantInvitationAction } from "../revoke-assistant-invitation-action";

interface PromoteAssistantOptions {
  onPromoted: () => void;
  /** A recusa da API ou, sem resposta, o texto do erro. O formulário a mostra. */
  onFailure: (failure: ActionFailure | string | null) => void;
}

/** Convida o assistente da congregação. */
export function usePromoteAssistantMutation(
  congregationId: string,
  { onPromoted, onFailure }: PromoteAssistantOptions,
) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: (payload: PromoteAssistantPayload) => promoteAssistantAction(congregationId, payload),
    onSuccess: (result) => {
      if (!result.success) {
        onFailure(result);
        return;
      }

      onPromoted();
      invalidateCongregationTeamChanged(queryClient);
      toast.success("Convite de acesso enviado ao assistente.");
    },
    onError: (error) => onFailure(error instanceof Error ? error.message : null),
  });
}

interface TeamMutationOptions {
  action: () => Promise<ActionResult<unknown>>;
  successMessage: string;
  failureMessage: string;
  onFinished?: () => void;
}

/** O resultado vira toast. A falha de autenticação leva à entrada, com a tela como está. */
function useTeamMutation({ action, successMessage, failureMessage, onFinished }: TeamMutationOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();

  function handleFailure(failure: ActionFailure | string) {
    if (redirectOnAuthError(failure)) return;

    onFinished?.();
    toast.error(typeof failure === "string" ? failure : failure.error);
  }

  return useMutation({
    mutationFn: action,
    onSuccess: (result) => {
      if (!result.success) {
        handleFailure(result);
        return;
      }

      onFinished?.();
      invalidateCongregationTeamChanged(queryClient);
      toast.success(successMessage);
    },
    onError: (error) => handleFailure(error instanceof Error ? error.message : failureMessage),
  });
}

interface ConfirmedMutationOptions {
  /** Terminou, com sucesso ou recusa: a confirmação pode fechar. */
  onFinished: () => void;
}

/** Reenvia o convite pendente. */
export function useResendAssistantInvitationMutation(congregationId: string) {
  return useTeamMutation({
    action: () => resendAssistantInvitationAction(congregationId),
    successMessage: "Convite reenviado ao assistente.",
    failureMessage: "Não foi possível reenviar o convite.",
  });
}

/** Cancela o convite pendente. */
export function useRevokeAssistantInvitationMutation(congregationId: string, { onFinished }: ConfirmedMutationOptions) {
  return useTeamMutation({
    action: () => revokeAssistantInvitationAction(congregationId),
    successMessage: "Convite cancelado.",
    failureMessage: "Não foi possível cancelar o convite.",
    onFinished,
  });
}

/** Remove o acesso do assistente. */
export function useRemoveAssistantMutation(congregationId: string, { onFinished }: ConfirmedMutationOptions) {
  return useTeamMutation({
    action: () => removeAssistantAction(congregationId),
    successMessage: "Acesso do assistente removido.",
    failureMessage: "Não foi possível remover o acesso do assistente.",
    onFinished,
  });
}
