import { beforeEach, expect, it, vi } from "vitest";

import { SESSION_EXPIRED_DIGEST } from "@/shared/auth/constants";

import { API_UNAVAILABLE_DIGEST } from "../request-timeout";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), deleteSession: vi.fn(), readRenewalOutcome: vi.fn() }));

vi.mock("@/shared/auth/session", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSession: mocks.getSession,
  deleteSession: mocks.deleteSession,
}));
vi.mock("@/shared/auth/renewal-outcome", () => ({ readRenewalOutcome: mocks.readRenewalOutcome }));

import { renewalHandler } from "./renewal-handler";

function call() {
  return renewalHandler(new Request("https://suoac.com/api/auth/renewal"), { params: Promise.resolve({}) });
}

beforeEach(() => mocks.getSession.mockResolvedValue({ id: "user-1" }));

it("confirma a sessão renovada sem devolver nada dela", async () => {
  mocks.readRenewalOutcome.mockResolvedValue(null);

  const response = await call();

  expect(response.status).toBe(200);
  expect(await response.json()).toBeNull();
});

it.each([
  ["ended", 401, SESSION_EXPIRED_DIGEST, 1],
  ["other-account", 401, SESSION_EXPIRED_DIGEST, 0],
  ["unavailable", 503, API_UNAVAILABLE_DIGEST, 0],
])("com a renovação %s, responde %i como as outras leituras", async (outcome, status, code, deletions) => {
  mocks.readRenewalOutcome.mockResolvedValue(outcome);

  const response = await call();

  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ statusCode: status, code });
  expect(mocks.deleteSession).toHaveBeenCalledTimes(deletions);
});
