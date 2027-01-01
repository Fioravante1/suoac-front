import "server-only";

import { z } from "zod";

import { endpoints, httpClient } from "@/shared/api/http-client";
import { createReadHandler, readIdSchema } from "@/shared/api/read-handler";

import type { TeamMemberSummary } from "../../model";

/** Nome e papel de quem cuida da congregação, coordenador primeiro. Os dois papéis dela leem. */
export async function fetchTeamMembers(congregationId: string): Promise<TeamMemberSummary[]> {
  const { members } = await httpClient<{ members: TeamMemberSummary[] }>(
    endpoints.congregationTeam.members(congregationId),
  );

  return members;
}

export const teamMembersHandler = createReadHandler(z.object({ congregationId: readIdSchema }), ({ congregationId }) =>
  fetchTeamMembers(congregationId),
);
