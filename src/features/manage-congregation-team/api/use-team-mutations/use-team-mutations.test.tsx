import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import {
  usePromoteAssistantMutation,
  useRemoveAssistantMutation,
  useResendAssistantInvitationMutation,
  useRevokeAssistantInvitationMutation,
} from "./use-team-mutations";

const mocks = vi.hoisted(() => ({
  promoteAssistantAction: vi.fn(),
  removeAssistantAction: vi.fn(),
  resendAssistantInvitationAction: vi.fn(),
  revokeAssistantInvitationAction: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("../promote-assistant-action", () => ({ promoteAssistantAction: mocks.promoteAssistantAction }));
vi.mock("../remove-assistant-action", () => ({ removeAssistantAction: mocks.removeAssistantAction }));
vi.mock("../resend-assistant-invitation-action", () => ({
  resendAssistantInvitationAction: mocks.resendAssistantInvitationAction,
}));
vi.mock("../revoke-assistant-invitation-action", () => ({
  revokeAssistantInvitationAction: mocks.revokeAssistantInvitationAction,
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.success, error: mocks.error }) }));
vi.mock("@/shared/auth", () => ({ redirectOnAuthError: mocks.redirect }));

function setup<T>(useHook: () => T) {
  const client = createQueryClient();
  const invalidateQueries = vi.spyOn(client, "invalidateQueries");
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return { ...renderHook(useHook, { wrapper }), invalidateQueries };
}

beforeEach(() => {
  vi.clearAllMocks();
});

const teamChange = { queryKey: queryKeys.congregationTeam.all };

describe("usePromoteAssistantMutation", () => {
  it("avisa e atualiza a equipe", async () => {
    const onPromoted = vi.fn();
    const payload = { name: "Paulo", email: "paulo@email.com" };
    mocks.promoteAssistantAction.mockResolvedValue({ success: true, data: { id: "i1" } });
    const { result, invalidateQueries } = setup(() =>
      usePromoteAssistantMutation("g1", { onPromoted, onFailure: vi.fn() }),
    );

    act(() => result.current.mutate(payload));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Convite de acesso enviado ao assistente."));
    expect(mocks.promoteAssistantAction).toHaveBeenCalledWith("g1", payload);
    expect(onPromoted).toHaveBeenCalledOnce();
    expect(invalidateQueries).toHaveBeenCalledWith(teamChange);
  });
});

describe.each([
  {
    name: "remover o acesso",
    action: mocks.removeAssistantAction,
    useHook: (onFinished: () => void) => useRemoveAssistantMutation("g1", { onFinished }),
    success: "Acesso do assistente removido.",
  },
  {
    name: "cancelar o convite",
    action: mocks.revokeAssistantInvitationAction,
    useHook: (onFinished: () => void) => useRevokeAssistantInvitationMutation("g1", { onFinished }),
    success: "Convite cancelado.",
  },
])("$name", ({ action, useHook, success }) => {
  it("fecha a confirmação, avisa e atualiza a equipe", async () => {
    const onFinished = vi.fn();
    action.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useHook(onFinished));

    act(() => result.current.mutate());

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith(success));
    expect(action).toHaveBeenCalledWith("g1");
    expect(onFinished).toHaveBeenCalledOnce();
    expect(invalidateQueries).toHaveBeenCalledWith(teamChange);
  });

  it("na recusa, fecha a confirmação e mostra a mensagem", async () => {
    const onFinished = vi.fn();
    action.mockResolvedValue({ success: false, error: "Assistente não encontrado." });
    const { result, invalidateQueries } = setup(() => useHook(onFinished));

    act(() => result.current.mutate());

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Assistente não encontrado."));
    expect(onFinished).toHaveBeenCalledOnce();
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("na sessão expirada, sai da tela sem fechar nem avisar", async () => {
    const onFinished = vi.fn();
    const failure = { success: false, error: "Sessão expirada", code: "SESSION_EXPIRED" };
    action.mockResolvedValue(failure);
    mocks.redirect.mockReturnValueOnce(true);
    const { result } = setup(() => useHook(onFinished));

    act(() => result.current.mutate());

    await waitFor(() => expect(mocks.redirect).toHaveBeenCalledWith(failure));
    expect(onFinished).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });
});

describe("useResendAssistantInvitationMutation", () => {
  it("avisa o reenvio", async () => {
    mocks.resendAssistantInvitationAction.mockResolvedValue({ success: true, data: { id: "i1" } });
    const { result, invalidateQueries } = setup(() => useResendAssistantInvitationMutation("g1"));

    act(() => result.current.mutate());

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Convite reenviado ao assistente."));
    expect(invalidateQueries).toHaveBeenCalledWith(teamChange);
  });
});
