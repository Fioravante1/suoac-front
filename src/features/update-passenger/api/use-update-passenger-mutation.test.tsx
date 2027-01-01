import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { useUpdatePassengerMutation } from "./use-update-passenger-mutation";

const mocks = vi.hoisted(() => ({ updatePassengerAction: vi.fn(), success: vi.fn(), error: vi.fn() }));

vi.mock("./update-passenger-action", () => ({ updatePassengerAction: mocks.updatePassengerAction }));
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

describe("useUpdatePassengerMutation", () => {
  it("avisa, fecha e atualiza o que mudou", async () => {
    const onSaved = vi.fn();
    mocks.updatePassengerAction.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useUpdatePassengerMutation({ onSaved }));

    act(() => result.current.mutate({ id: "p1", values: { name: "João Silva", rg: "12345678X" } }));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Passageiro atualizado com sucesso."));
    expect(mocks.updatePassengerAction).toHaveBeenCalledWith("p1", { name: "João Silva", rg: "12345678X" });
    expect(onSaved).toHaveBeenCalledOnce();
    expect(invalidateQueries.mock.calls).toEqual([
      [{ queryKey: queryKeys.passengers.all }],
      [{ queryKey: queryKeys.buses.all }],
      [{ queryKey: queryKeys.dashboard.all }],
    ]);
  });

  it("na recusa, mantém o formulário aberto e não atualiza nada", async () => {
    const onSaved = vi.fn();
    mocks.updatePassengerAction.mockResolvedValue({ success: false, error: "Recusado." });
    const { result, invalidateQueries } = setup(() => useUpdatePassengerMutation({ onSaved }));

    await act(() => result.current.mutateAsync({ id: "p1", values: { name: "João Silva", rg: "12345678X" } }));

    expect(invalidateQueries).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
