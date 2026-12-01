import { queryKeys } from "@/shared/api";

import { fetchPasswordChangeContext } from "./fetch-password-change-context-query";

/**
 * Buscado sob demanda, a cada abertura do modal: contagem de sessoes e tentativas restantes mudam
 * sem a tela saber, e mostrar um numero velho num card de seguranca e pior que esperar a resposta.
 * Por isso nada fica em cache depois que o modal fecha.
 */
export function passwordChangeContextOptions(userId: string) {
  return {
    queryKey: queryKeys.auth.passwordChangeContext(userId),
    queryFn: () => fetchPasswordChangeContext(),
    enabled: Boolean(userId),
    staleTime: 0,
    gcTime: 0,
  } as const;
}
