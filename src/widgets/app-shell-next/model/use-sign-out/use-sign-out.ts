"use client";

import { useTransition } from "react";

import { signOut as endSession } from "@/features/sign-in";
import { useToast } from "@/shared/ui/toast";

const SIGN_OUT_FAILED = "Não foi possível sair. Verifique sua conexão e tente de novo.";

export interface SignOutState {
  signOut: () => void;
  /** Saída a caminho: da chamada até a tela de entrada abrir, ou até a falha. */
  isSigningOut: boolean;
}

/**
 * Sai da conta pelo mesmo caminho do shell antigo, mas sem deixar a falha de rede derrubar a
 * tela: quem estava no painel continua nele, com a mensagem do motivo.
 *
 * Quando a saída dá certo, a página recarrega na tela de entrada e a chamada não termina
 * (`signOut`, em `features/sign-in`): `isSigningOut` segue ligado até lá.
 */
export function useSignOut(): SignOutState {
  const [isSigningOut, startTransition] = useTransition();
  const toast = useToast();

  function signOut() {
    if (isSigningOut) return;

    startTransition(async () => {
      try {
        await endSession();
      } catch {
        toast.error(SIGN_OUT_FAILED);
      }
    });
  }

  return { signOut, isSigningOut };
}
