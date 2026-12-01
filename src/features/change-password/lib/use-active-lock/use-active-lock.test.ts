import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createPasswordLock, useActiveLock, type PasswordLock } from "./use-active-lock";

const LOCKED_UNTIL = "2026-11-30T19:15:00.000Z";
const LOCK = createPasswordLock(LOCKED_UNTIL, undefined);

describe("useActiveLock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T19:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("devolve o prazo enquanto o bloqueio vale e libera quando o instante chega", () => {
    const { result } = renderHook(() => useActiveLock(LOCK));

    expect(result.current).toBe(LOCKED_UNTIL);

    act(() => vi.advanceTimersByTime(14 * 60_000));
    expect(result.current).toBe(LOCKED_UNTIL);

    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBeNull();
  });

  it("libera logo quando o prazo já passou", () => {
    const pastLock = createPasswordLock("2026-11-30T18:00:00.000Z", undefined);
    const { result } = renderHook(() => useActiveLock(pastLock));

    act(() => vi.advanceTimersByTime(0));

    expect(result.current).toBeNull();
  });

  it("não bloqueia sem prazo", () => {
    const { result } = renderHook(() => useActiveLock(null));

    expect(result.current).toBeNull();
  });

  it("um novo prazo volta a bloquear depois de um bloqueio vencido", () => {
    const { result, rerender } = renderHook(({ lock }) => useActiveLock(lock), {
      initialProps: { lock: LOCK as PasswordLock | null },
    });
    act(() => vi.advanceTimersByTime(15 * 60_000));
    expect(result.current).toBeNull();

    rerender({ lock: createPasswordLock("2026-11-30T19:30:00.000Z", undefined) });

    expect(result.current).toBe("2026-11-30T19:30:00.000Z");
  });

  it("um novo bloqueio com o MESMO prazo, depois de o anterior vencer, volta a valer", () => {
    // Aparelho adiantado: o timer local venceu o primeiro bloqueio antes do servidor, que seguiu
    // bloqueando e respondeu de novo com o mesmo `lockedUntil`.
    const { result, rerender } = renderHook(({ lock }) => useActiveLock(lock), {
      initialProps: { lock: LOCK as PasswordLock | null },
    });
    act(() => vi.advanceTimersByTime(15 * 60_000));
    expect(result.current).toBeNull();

    rerender({ lock: createPasswordLock(LOCKED_UNTIL, 900) });

    expect(result.current).toBe(LOCKED_UNTIL);
    act(() => vi.advanceTimersByTime(899_000));
    expect(result.current).toBe(LOCKED_UNTIL);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBeNull();
  });

  it("conta retryAfterSeconds pelo relógio do aparelho, não pelo instante da API", () => {
    const lock = createPasswordLock("2026-11-30T18:00:00.000Z", 600);

    expect(lock.expiresAt).toBe(Date.now() + 600_000);
  });

  it("desfaz o timer ao desmontar", () => {
    const { unmount } = renderHook(() => useActiveLock(LOCK));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
