import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { UserProfile } from "../../model/user";

/**
 * O `userId` entra apenas na chave do cache; a API identifica o usuário pelo token.
 * `throwOnError: false` mantém a falha local ao modal Meu perfil, com opção de tentar de novo.
 */
export function myProfileOptions(userId: string) {
  return {
    queryKey: queryKeys.users.me(userId),
    queryFn: () => fetchRead<UserProfile>(readPaths.users.me),
    enabled: Boolean(userId),
    throwOnError: false,
  } as const;
}
