import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requestPageTop, useOpenAtPageTop } from "./page-top";

const mocks = vi.hoisted(() => ({ usePathname: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: mocks.usePathname }));

describe("page-top", () => {
  const scrollTo = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("scrollTo", scrollTo);
    window.history.replaceState(null, "", "/dashboard");
    mocks.usePathname.mockReturnValue("/dashboard");
  });

  afterEach(() => vi.unstubAllGlobals());

  function openShell() {
    const { rerender } = renderHook(() => useOpenAtPageTop());

    return (pathname: string) => {
      mocks.usePathname.mockReturnValue(pathname);
      rerender();
    };
  }

  it("só rola quando a tela pedida entra, para o voltar guardar a posição da anterior", () => {
    const goTo = openShell();

    requestPageTop("/financial");
    expect(scrollTo).not.toHaveBeenCalled();

    goTo("/financial");
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });

  it("não mexe na rolagem de quem volta ou chega por outro link", () => {
    const goTo = openShell();

    goTo("/financial");

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("esquece o pedido quando outra tela entra no lugar", () => {
    const goTo = openShell();

    requestPageTop("/financial");
    goTo("/congregations");
    goTo("/financial");

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("volta ao topo na hora ao tocar na aba já aberta", () => {
    openShell();

    requestPageTop("/dashboard");

    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });
});
