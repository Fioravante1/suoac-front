import { fetchRead, queryKeys, readPaths } from "@/shared/api";

import type { TeamMemberSummary } from "../../model";

export function teamMembersOptions(congregationId: string) {
  return {
    queryKey: queryKeys.congregationTeam.members(congregationId),
    queryFn: () => fetchRead<TeamMemberSummary[]>(readPaths.congregations.teamMembers(congregationId)),
    enabled: Boolean(congregationId),
    // O bloco que mostra a equipe trata a própria falha, sem derrubar a página.
    throwOnError: false,
  } as const;
}
