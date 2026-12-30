import { ACCOUNT_COOKIE } from "../constants";

const CHANNEL_NAME = "suoac-account";

/** O aviso entre abas: so o id da conta que passou a valer, ou `null` quando a sessao foi encerrada. */
interface AccountNotice {
  accountId: string | null;
}

/**
 * Um canal por documento: o `BroadcastChannel` nao entrega a mensagem ao proprio objeto que a enviou, e e
 * isso que impede a aba que avisou de reagir ao aviso.
 */
let channel: BroadcastChannel | null = null;

function openChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;

  try {
    channel ??= new BroadcastChannel(CHANNEL_NAME);
  } catch {
    // Navegador que bloqueia o armazenamento do site recusa o canal: resta a conferencia ao voltar a aba.
  }

  return channel;
}

function isAccountNotice(value: unknown): value is AccountNotice {
  if (typeof value !== "object" || value === null || !("accountId" in value)) return false;

  return typeof value.accountId === "string" || value.accountId === null;
}

/** A conta dona dos cookies neste instante; `null` quando nao ha como saber. */
function readCurrentAccountId(): string | null {
  const entry = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${ACCOUNT_COOKIE}=`));

  return entry ? decodeURIComponent(entry.slice(ACCOUNT_COOKIE.length + 1)) : null;
}

/** Conta as outras abas qual conta esta valendo; `null` quando a pessoa saiu. */
export function announceAccount(accountId: string | null): void {
  openChannel()?.postMessage({ accountId } satisfies AccountNotice);
}

interface AccountWatcher {
  /** Os cookies passaram a ser de outra conta. */
  onSwitch: () => void;
  /** A sessao foi encerrada em outra aba. */
  onSignOut: () => void;
}

/**
 * Acompanha a conta que esta tela mostra e devolve a funcao que para de acompanhar.
 *
 * O aviso das outras abas cobre a aba acordada. A que ficou congelada em segundo plano pode nao o
 * receber: ao voltar a ficar visivel, ela confere o cookie, sem chamar o servidor. Cookie ausente nao diz
 * nada (a sessao pode ser anterior a ele) e nao causa reacao: sem sessao, a proxima chamada leva a entrada.
 */
export function watchAccount(accountId: string, { onSwitch, onSignOut }: AccountWatcher): () => void {
  const source = openChannel();

  function handleNotice(event: MessageEvent<unknown>) {
    if (!isAccountNotice(event.data) || event.data.accountId === accountId) return;
    if (event.data.accountId === null) return onSignOut();

    onSwitch();
  }

  function handleVisibilityChange() {
    if (document.visibilityState !== "visible") return;

    const currentAccountId = readCurrentAccountId();

    if (currentAccountId !== null && currentAccountId !== accountId) onSwitch();
  }

  source?.addEventListener("message", handleNotice);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    source?.removeEventListener("message", handleNotice);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}
