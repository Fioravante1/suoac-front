import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeBroadcastChannel } from "./fake-broadcast-channel.testing";

const handlers = { onSwitch: vi.fn(), onSignOut: vi.fn() };

/** Cada import e uma aba: o canal e um por documento. */
async function openTab() {
  vi.resetModules();
  return import("./account-channel");
}

function returnToTab(state: DocumentVisibilityState = "visible") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("aviso de conta entre abas", () => {
  let stopWatching = () => {};

  beforeEach(() => {
    vi.clearAllMocks();
    FakeBroadcastChannel.reset();
    vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
  });

  afterEach(() => {
    stopWatching();
    stopWatching = () => {};
    document.cookie = "suoac-account=; max-age=0";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("avisa a aba parada quando outra conta entra, só com o id", async () => {
    const [idle, other] = [await openTab(), await openTab()];
    stopWatching = idle.watchAccount("conta-1", handlers);

    other.announceAccount("conta-2");

    expect(handlers.onSwitch).toHaveBeenCalledOnce();
    expect(FakeBroadcastChannel.sent).toEqual([{ accountId: "conta-2" }]);
  });

  it("não reage à mesma conta entrando de novo", async () => {
    const [idle, other] = [await openTab(), await openTab()];
    stopWatching = idle.watchAccount("conta-1", handlers);

    other.announceAccount("conta-1");

    expect(handlers.onSwitch).not.toHaveBeenCalled();
    expect(handlers.onSignOut).not.toHaveBeenCalled();
  });

  it("separa a saída da troca de conta", async () => {
    const [idle, other] = [await openTab(), await openTab()];
    stopWatching = idle.watchAccount("conta-1", handlers);

    other.announceAccount(null);

    expect(handlers.onSignOut).toHaveBeenCalledOnce();
    expect(handlers.onSwitch).not.toHaveBeenCalled();
  });

  it("a aba que avisou não reage ao próprio aviso", async () => {
    const tab = await openTab();
    stopWatching = tab.watchAccount("conta-1", handlers);

    tab.announceAccount("conta-2");
    tab.announceAccount(null);

    expect(handlers.onSwitch).not.toHaveBeenCalled();
    expect(handlers.onSignOut).not.toHaveBeenCalled();
  });

  it("ignora mensagem em formato desconhecido e para de ouvir quando pedido", async () => {
    const [idle, other] = [await openTab(), await openTab()];
    const stop = idle.watchAccount("conta-1", handlers);

    new FakeBroadcastChannel("suoac-account").postMessage("conta-2");
    new FakeBroadcastChannel("suoac-account").postMessage({ accountId: 2 });
    stop();
    other.announceAccount("conta-2");

    expect(handlers.onSwitch).not.toHaveBeenCalled();
  });

  it("ao voltar a ficar visível, percebe pelo cookie a troca que não foi avisada", async () => {
    const tab = await openTab();
    stopWatching = tab.watchAccount("conta-1", handlers);
    document.cookie = "suoac-account=conta-2";

    returnToTab("hidden");
    expect(handlers.onSwitch).not.toHaveBeenCalled();

    returnToTab();
    expect(handlers.onSwitch).toHaveBeenCalledOnce();
  });

  it("ao voltar, não reage com a mesma conta nem sem o cookie", async () => {
    const tab = await openTab();
    stopWatching = tab.watchAccount("conta-1", handlers);

    returnToTab();
    document.cookie = "suoac-account=conta-1";
    returnToTab();

    expect(handlers.onSwitch).not.toHaveBeenCalled();
  });

  it.each([
    ["não existe", undefined],
    [
      "é recusado",
      class {
        constructor() {
          throw new DOMException("bloqueado", "SecurityError");
        }
      },
    ],
  ])("sem erro quando o canal %s: resta a conferência ao voltar", async (_, channelClass) => {
    vi.stubGlobal("BroadcastChannel", channelClass);
    const tab = await openTab();

    stopWatching = tab.watchAccount("conta-1", handlers);
    expect(() => tab.announceAccount("conta-1")).not.toThrow();
    document.cookie = "suoac-account=conta-2";
    returnToTab();

    expect(handlers.onSwitch).toHaveBeenCalledOnce();
  });
});
