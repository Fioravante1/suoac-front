import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOCK_WAIT_MS, renewOnce } from "./renew-once";

const renew = vi.fn<() => Promise<void>>();

/** Põe `navigator.locks` no navegador do teste, que não o tem. */
function stubLocks(request?: (name: string, options: LockOptions, run: () => Promise<void>) => Promise<void>) {
  vi.stubGlobal("navigator", { locks: request && { request } });
}

describe("renewOnce", () => {
  beforeEach(() => renew.mockResolvedValue(undefined));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("sem suporte a trava entre abas, renova uma vez para todas as leituras da aba", async () => {
    stubLocks();

    await Promise.all([renewOnce(renew), renewOnce(renew), renewOnce(renew)]);

    expect(renew).toHaveBeenCalledOnce();
  });

  it("divide a falha e recomeça na leitura seguinte", async () => {
    stubLocks((_name, _options, run) => run());
    renew.mockRejectedValueOnce(new Error("recusada"));

    const results = await Promise.allSettled([renewOnce(renew), renewOnce(renew)]);

    expect(results.map(({ status }) => status)).toEqual(["rejected", "rejected"]);
    expect(renew).toHaveBeenCalledOnce();

    await renewOnce(renew);
    expect(renew).toHaveBeenCalledTimes(2);
  });

  it("não espera para sempre pela outra aba", async () => {
    vi.useFakeTimers();
    stubLocks(
      (_name, { signal }) =>
        new Promise((_resolve, reject) => signal?.addEventListener("abort", () => reject(signal.reason))),
    );

    const renewal = renewOnce(renew);
    expect(renew).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(LOCK_WAIT_MS);
    await renewal;

    expect(renew).toHaveBeenCalledOnce();
  });
});
