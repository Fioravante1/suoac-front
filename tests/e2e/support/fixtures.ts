/**
 * Fixtures do shell novo para as specs. Os dados vivem em `shell-fixtures.mjs`, que o
 * servidor simulado tambem le; aqui entram so os tipos que as specs usam.
 */
import type { SessionUser } from "@/shared/auth";

import * as fixtures from "./shell-fixtures.mjs";

export const {
  E2E_NOW,
  CONG_JARDIM_ID,
  CONG_VILA_ID,
  EVENT_OPEN_ID,
  EVENT_CLOSED_ID,
  EVENT_DRAFT_ID,
  EVENT_CANCELLED_ID,
  EVENT_E2E_CLOSE_ID,
  EVENT_E2E_FINALIZE_ID,
} = fixtures;
export interface E2eUser {
  user: SessionUser;
  accessToken: string;
}

export const CIRCUIT_COORDINATOR: E2eUser = {
  user: fixtures.USERS.circuitCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.circuitCoordinator,
};

export const CIRCUIT_EMPTY_COORDINATOR: E2eUser = {
  user: fixtures.USERS.circuitEmptyCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.circuitEmptyCoordinator,
};

export const CONGREGATION_COORDINATOR: E2eUser = {
  user: fixtures.USERS.congregationCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.congregationCoordinator,
};

export const CONGREGATION_ASSISTANT: E2eUser = {
  user: fixtures.USERS.congregationAssistant as SessionUser,
  accessToken: fixtures.TOKENS.congregationAssistant,
};
