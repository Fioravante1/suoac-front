import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCountdown } from "./use-countdown";

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("começa no total", () => {
    const { result } = renderHook(() => useCountdown(60));

    expect(result.current.secondsLeft).toBe(60);
  });

  it("perde um segundo por segundo e para no zero", () => {
    const { result } = renderHook(() => useCountdown(3));

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(2);

    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(0);

    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.secondsLeft).toBe(0);
  });

  it("recomeça do total ao reiniciar", () => {
    const { result } = renderHook(() => useCountdown(3));

    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.restart());

    expect(result.current.secondsLeft).toBe(3);
  });
});
