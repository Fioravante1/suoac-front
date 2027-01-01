const LOCK_NAME = "suoac-renewal";

/** Quanto esperar pela renovacao de outra aba antes de seguir sem ela. */
export const LOCK_WAIT_MS = 10_000;

let pending: Promise<void> | null = null;

/**
 * Faz as leituras da aba dividirem uma renovacao: a primeira chama `renew`, e as que chegam enquanto ela roda
 * recebem o mesmo resultado, inclusive a falha. Terminada, a proxima leitura comeca outra.
 */
export function renewOnce(renew: () => Promise<void>): Promise<void> {
  pending ??= withTabLock(renew).finally(() => {
    pending = null;
  });

  return pending;
}

/**
 * Uma aba de cada vez: a que esperou encontra os cookies novos, e o proxy a deixa passar sem renovar. E so
 * economia, nunca condicao: sem suporte do navegador, ou com a vez demorando, segue sozinha.
 */
async function withTabLock(renew: () => Promise<void>): Promise<void> {
  if (!navigator.locks) return renew();

  const wait = new AbortController();
  const timer = setTimeout(() => wait.abort(), LOCK_WAIT_MS);
  let hasStarted = false;

  try {
    await navigator.locks.request(LOCK_NAME, { signal: wait.signal }, () => {
      clearTimeout(timer);
      hasStarted = true;

      return renew();
    });
  } catch (error) {
    if (hasStarted) throw error;

    return renew();
  } finally {
    clearTimeout(timer);
  }
}
