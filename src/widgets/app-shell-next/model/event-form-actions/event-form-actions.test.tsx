import type { ReactNode } from "react";
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventFormActionsContext, useEventFormActions } from "./event-form-actions";

describe("useEventFormActions", () => {
  it("devolve as ações do host", () => {
    const actions = { openCreate: vi.fn(), openEdit: vi.fn() };
    function wrapper({ children }: { children: ReactNode }) {
      return <EventFormActionsContext value={actions}>{children}</EventFormActionsContext>;
    }

    const { result } = renderHook(() => useEventFormActions(), { wrapper });

    expect(result.current).toBe(actions);
  });

  it("falha fora do host, para o botão sem destino aparecer no desenvolvimento", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useEventFormActions())).toThrow(/EventFormHost/);
  });
});
