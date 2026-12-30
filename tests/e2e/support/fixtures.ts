/**
 * Fixtures do shell novo para as specs. Os dados vivem em `shell-fixtures.mjs`, que o
 * servidor simulado tambem le; aqui entram so os tipos que as specs usam.
 */
import type { SessionUser } from "@/shared/auth";

import * as overviewFixtures from "./overview-fixtures.mjs";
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
  EVENT_E2E_RENEWAL_ID,
} = fixtures;

export const {
  EVENT_OVERVIEW_ID,
  EVENT_SEAT_SWAP_ID,
  EVENT_SEAT_TAKEN_ID,
  EVENT_ADD_BUSES_ID,
  EVENT_WITHOUT_BUSES_ID,
  EVENT_OCCUPANCY_DOWN_ID,
  EVENT_CONGREGATION_ID,
} = overviewFixtures;

export interface E2eUser {
  user: SessionUser;
  accessToken: string;
  /** Ausente, vale o token fixo da conta, que a API simulada sempre renova. */
  refreshToken?: string;
}

export const CIRCUIT_COORDINATOR: E2eUser = {
  user: fixtures.USERS.circuitCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.circuitCoordinator,
};

export const CIRCUIT_EMPTY_COORDINATOR: E2eUser = {
  user: fixtures.USERS.circuitEmptyCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.circuitEmptyCoordinator,
};

/** O circuito grande da Visao geral nova. */
export const OVERVIEW_COORDINATOR: E2eUser = {
  user: fixtures.USERS.overviewCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.overviewCoordinator,
};

export const CONGREGATION_COORDINATOR: E2eUser = {
  user: fixtures.USERS.congregationCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.congregationCoordinator,
};

export const CONGREGATION_ASSISTANT: E2eUser = {
  user: fixtures.USERS.congregationAssistant as SessionUser,
  accessToken: fixtures.TOKENS.congregationAssistant,
};

export const OTHER_CONGREGATION_COORDINATOR: E2eUser = {
  user: fixtures.USERS.otherCongregationCoordinator as SessionUser,
  accessToken: fixtures.TOKENS.otherCongregationCoordinator,
};

export const FIRST_ACCESS_USER: E2eUser = {
  user: fixtures.USERS.firstAccess as SessionUser,
  accessToken: fixtures.TOKENS.firstAccess,
};
