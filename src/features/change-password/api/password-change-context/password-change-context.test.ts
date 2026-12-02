import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  httpClient: mocks.httpClient,
  endpoints: { auth: { passwordChangeContext: "/auth/password-change-context" } },
}));

import { fetchPasswordChangeContext } from "./fetch-password-change-context-query";
import { passwordChangeContextOptions } from "./password-change-context-options";

describe("contexto da troca de senha", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lê o contexto do endpoint da API", async () => {
    const context = {
      passwordChangedAt: null,
      otherActiveSessionsCount: 0,
      lastOtherSessionAt: null,
      lockedUntil: null,
      remainingAttempts: 5,
    };
    mocks.httpClient.mockResolvedValue(context);

    await expect(fetchPasswordChangeContext()).resolves.toEqual(context);
    expect(mocks.httpClient).toHaveBeenCalledWith("/auth/password-change-context");
  });

  it("chaveia o cache pelo usuário e não guarda nada depois que o modal fecha", () => {
    const options = passwordChangeContextOptions("user-1");

    expect(options.queryKey).toEqual(["suoac", "auth", "password-change-context", "user-1"]);
    expect(options.enabled).toBe(true);
    expect(options.staleTime).toBe(0);
    expect(options.gcTime).toBe(0);
  });

  it("não busca sem usuário na sessão", () => {
    expect(passwordChangeContextOptions("").enabled).toBe(false);
  });
});
