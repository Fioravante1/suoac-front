import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { PasswordChangeContext } from "./password-change-context.dto";

/**
 * Buscado sob demanda, a cada abertura do modal: contagem de sessoes e tentativas restantes mudam
 * sem a tela saber, e mostrar um numero velho num card de seguranca e pior que esperar a resposta.
 * Por isso nada fica em cache depois que o modal fecha.
 */
export function passwordChangeContextOptions(userId: string) {
  return {
    queryKey: queryKeys.auth.passwordChangeContext(userId),
    queryFn: () => fetchRead<PasswordChangeContext>(readPaths.auth.passwordChangeContext),
    enabled: Boolean(userId),
    staleTime: 0,
    gcTime: 0,
  } as const;
}
