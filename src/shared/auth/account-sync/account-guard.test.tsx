import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  announceAccount: vi.fn(),
  watchAccount: vi.fn(),
  stopWatching: vi.fn(),
  reloadAsCurrentAccount: vi.fn(),
  leaveAfterSignOut: vi.fn(),
  user: null as { id: string; name: string } | null,
}));

vi.mock("./account-channel", () => ({
  announceAccount: mocks.announceAccount,
  watchAccount: mocks.watchAccount,
}));
vi.mock("../session-redirect", () => ({
  reloadAsCurrentAccount: mocks.reloadAsCurrentAccount,
  leaveAfterSignOut: mocks.leaveAfterSignOut,
}));
vi.mock("../auth-context", () => ({ useAuth: () => ({ user: mocks.user }) }));

import { AccountGuard } from "./account-guard";

describe("AccountGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.watchAccount.mockReturnValue(mocks.stopWatching);
    mocks.user = { id: "conta-1", name: "Marcos" };
  });

  it("avisa a conta desta tela e recarrega ou sai conforme o que as outras avisam", () => {
    render(<AccountGuard />);

    expect(mocks.announceAccount).toHaveBeenCalledExactlyOnceWith("conta-1");
    expect(mocks.watchAccount).toHaveBeenCalledExactlyOnceWith("conta-1", {
      onSwitch: mocks.reloadAsCurrentAccount,
      onSignOut: mocks.leaveAfterSignOut,
    });
  });

  it("não avisa de novo quando só o nome muda", () => {
    const { rerender } = render(<AccountGuard />);

    mocks.user = { id: "conta-1", name: "Marcos Oliveira" };
    rerender(<AccountGuard />);

    expect(mocks.announceAccount).toHaveBeenCalledOnce();
  });

  it("para de acompanhar ao desmontar", () => {
    render(<AccountGuard />).unmount();

    expect(mocks.stopWatching).toHaveBeenCalledOnce();
  });

  it("não faz nada sem sessão", () => {
    mocks.user = null;

    render(<AccountGuard />);

    expect(mocks.announceAccount).not.toHaveBeenCalled();
    expect(mocks.watchAccount).not.toHaveBeenCalled();
  });
});
