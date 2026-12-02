"use client";

import { useEffect, useState } from "react";

/**
 * Um bloqueio por tentativas: `until` e o instante que a API informou (para mostrar "tente as
 * HH:mm") e `expiresAt` e quando ele acaba pelo relogio deste aparelho, que e o que o timer espera.
 */
export interface PasswordLock {
  until: string;
  expiresAt: number;
}

/**
 * Monta o bloqueio de uma resposta da API. Com `retryAfterSeconds`, o fim e contado a partir de
 * agora no relogio do aparelho: um aparelho adiantado ou atrasado em relacao ao servidor nao libera
 * os campos antes da hora nem os prende depois dela. Sem ele, so resta o instante da API.
 */
export function createPasswordLock(
  until: string,
  retryAfterSeconds: number | undefined,
  now = Date.now(),
): PasswordLock {
  const expiresAt = retryAfterSeconds === undefined ? new Date(until).getTime() : now + retryAfterSeconds * 1000;

  return { until, expiresAt };
}

/** O bloqueio ja acabou pelo relogio deste aparelho. */
export function isPasswordLockExpired(lock: PasswordLock): boolean {
  return lock.expiresAt <= Date.now();
}

/**
 * O bloqueio so vale ate `expiresAt`: devolve o prazo enquanto vale e `null` depois, sem a pessoa
 * precisar fechar e reabrir o modal. O timer e desfeito ao desmontar ou quando chega outro bloqueio.
 *
 * O vencimento e guardado por **objeto**, e nao pela string do prazo: cada resposta de bloqueio da
 * API e um bloqueio novo, mesmo com o mesmo `until`, e volta a valer.
 */
export function useActiveLock(lock: PasswordLock | null): string | null {
  const [expiredLock, setExpiredLock] = useState<PasswordLock | null>(null);

  useEffect(() => {
    if (lock === null) return;

    const timeout = setTimeout(() => setExpiredLock(lock), Math.max(0, lock.expiresAt - Date.now()));

    return () => clearTimeout(timeout);
  }, [lock]);

  if (lock === null || lock === expiredLock) return null;

  return lock.until;
}
