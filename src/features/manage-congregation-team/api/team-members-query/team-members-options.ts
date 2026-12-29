import { queryKeys } from "@/shared/api";

import { fetchTeamMembers } from "./team-members-query";

export function teamMembersOptions(congregationId: string) {
  return {
    queryKey: queryKeys.congregationTeam.members(congregationId),
    queryFn: () => fetchTeamMembers(congregationId),
    enabled: Boolean(congregationId),
    // O bloco que mostra a equipe trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
