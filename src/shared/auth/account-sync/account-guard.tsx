"use client";

import { useEffect } from "react";

import { useAuth } from "../auth-context";
import { leaveAfterSignOut, reloadAsCurrentAccount } from "../session-redirect";

import { announceAccount, watchAccount } from "./account-channel";

/**
 * Mantem a tela privada na conta dos cookies, que todas as abas dividem.
 *
 * Avisa a conta ao montar, e nao em cada formulario de entrada: toda entrada termina numa tela privada
 * recarregada, entao um ponto so cobre login, convite e autocadastro. Nao ha laco: a aba que recarrega
 * monta com a conta que os cookies tem, e o aviso dela e igual ao de quem a fez recarregar.
 *
 * Ja vem no `SessionGuard`; so a tela privada fora dele (troca de senha obrigatoria) o usa direto.
 */
export function AccountGuard() {
  const { user } = useAuth();
  const accountId = user?.id;

  useEffect(() => {
    if (!accountId) return;

    const stopWatching = watchAccount(accountId, {
      onSwitch: reloadAsCurrentAccount,
      onSignOut: leaveAfterSignOut,
    });
    announceAccount(accountId);

    return stopWatching;
  }, [accountId]);

  return null;
}
