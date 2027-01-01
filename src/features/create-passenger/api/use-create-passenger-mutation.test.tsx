import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { useCreatePassengerMutation } from "./use-create-passenger-mutation";

const mocks = vi.hoisted(() => ({ createPassengerAction: vi.fn(), success: vi.fn(), error: vi.fn() }));

vi.mock("./create-passenger-action", () => ({ createPassengerAction: mocks.createPassengerAction }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.success, error: mocks.error }) }));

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

describe("useCreatePassengerMutation", () => {
  it("avisa, fecha e atualiza o que mudou", async () => {
    const onSaved = vi.fn();
    mocks.createPassengerAction.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useCreatePassengerMutation({ congregationId: "g1", onSaved }));

    act(() => result.current.mutate({ name: "João Silva", rg: "12345678X" }));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Passageiro cadastrado com sucesso."));
    expect(mocks.createPassengerAction).toHaveBeenCalledWith("g1", { name: "João Silva", rg: "12345678X" });
    expect(onSaved).toHaveBeenCalledOnce();
    expect(invalidateQueries.mock.calls).toEqual([[{ queryKey: queryKeys.passengers.all }]]);
  });

  it("na recusa, mantém o formulário aberto e não atualiza nada", async () => {
    const onSaved = vi.fn();
    mocks.createPassengerAction.mockResolvedValue({ success: false, error: "Recusado." });
    const { result, invalidateQueries } = setup(() => useCreatePassengerMutation({ congregationId: "g1", onSaved }));

    await act(() => result.current.mutateAsync({ name: "João Silva", rg: "12345678X" }));

    expect(invalidateQueries).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
