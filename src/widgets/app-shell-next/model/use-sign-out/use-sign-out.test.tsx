import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ endSession: vi.fn(), toastError: vi.fn() }));

vi.mock("@/features/sign-in", () => ({ signOut: mocks.endSession }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ error: mocks.toastError }) }));

import { useSignOut } from "./use-sign-out";

describe("useSignOut", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("chama a saída e fica ocupado enquanto ela não termina", async () => {
    let finish: () => void = () => {};
    mocks.endSession.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useSignOut());

    act(() => result.current.signOut());

    expect(mocks.endSession).toHaveBeenCalledOnce();
    expect(result.current.isSigningOut).toBe(true);

    await act(async () => finish());

    expect(result.current.isSigningOut).toBe(false);
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("com falha de rede, avisa o motivo e devolve o controle a quem está na tela", async () => {
    mocks.endSession.mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = renderHook(() => useSignOut());

    act(() => result.current.signOut());

    await waitFor(() => expect(result.current.isSigningOut).toBe(false));
    expect(mocks.toastError).toHaveBeenCalledWith("Não foi possível sair. Verifique sua conexão e tente de novo.");
  });

  it("ignora um segundo pedido enquanto a saída está a caminho", () => {
    mocks.endSession.mockReturnValue(new Promise<void>(() => {}));
    const { result } = renderHook(() => useSignOut());

    act(() => result.current.signOut());
    act(() => result.current.signOut());

    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
});
