import { queryKeys } from "@/shared/api";

import { fetchCongregationTeam } from "./congregation-team-query";

export function congregationTeamOptions(congregationId: string) {
  return {
    queryKey: queryKeys.congregationTeam.detail(congregationId),
    queryFn: () => fetchCongregationTeam(congregationId),
    enabled: Boolean(congregationId),
  } as const;
}
