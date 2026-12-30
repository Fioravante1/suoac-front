import "server-only";

import { headers } from "next/headers";

/**
 * Por que o proxy deixou passar uma requisicao sem token valido:
 *
 * - `ended`: a API recusou a renovacao em todas as tentativas, e a sessao acabou;
 * - `other-account`: entre uma tentativa e outra, os cookies passaram a ser de outra conta;
 * - `unavailable`: a API nao respondeu a renovacao, e nao se sabe se a sessao vale.
 */
const RENEWAL_OUTCOMES = ["ended", "other-account", "unavailable"] as const;

export type RenewalOutcome = (typeof RENEWAL_OUTCOMES)[number];

const RENEWAL_OUTCOME_HEADER = "x-suoac-renewal";

/** Copia os cabecalhos com o resultado da renovacao. O valor que vier do navegador e sempre descartado. */
export function withRenewalOutcome(requestHeaders: Headers, outcome: RenewalOutcome | null): Headers {
  const nextHeaders = new Headers(requestHeaders);

  nextHeaders.delete(RENEWAL_OUTCOME_HEADER);
  if (outcome) nextHeaders.set(RENEWAL_OUTCOME_HEADER, outcome);

  return nextHeaders;
}

/** O resultado que o proxy anotou nesta requisicao; `null` quando nao ha nada a tratar. */
export async function readRenewalOutcome(): Promise<RenewalOutcome | null> {
  const value = await readHeader();

  return RENEWAL_OUTCOMES.find((outcome) => outcome === value) ?? null;
}

async function readHeader(): Promise<string | null> {
  try {
    return (await headers()).get(RENEWAL_OUTCOME_HEADER);
  } catch {
    // Fora de uma requisicao nao ha cabecalho, nem proxy que o escreva.
    return null;
  }
}
