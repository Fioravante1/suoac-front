import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OverviewRedesignProvider, OverviewRedesignSync } from "./overview-redesign-sync";

const mocks = vi.hoisted(() => ({ router: { refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

function tree(layout: boolean, page: boolean) {
  return (
    <OverviewRedesignProvider isRedesigned={layout}>
      <OverviewRedesignSync isRedesigned={page}>
        <p>Tela</p>
      </OverviewRedesignSync>
    </OverviewRedesignProvider>
  );
}

describe("OverviewRedesignSync", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([true, false])("mostra a página, sem atualizar, quando o layout também decidiu %s", (decision) => {
    render(tree(decision, decision));

    expect(screen.getByText("Tela")).toBeInTheDocument();
    expect(mocks.router.refresh).not.toHaveBeenCalled();
  });

  it.each([
    { change: "ligada", layout: false, page: true },
    { change: "desligada", layout: true, page: false },
  ])("com a flag $change e o layout antigo, carrega e atualiza uma vez até concordarem", ({ layout, page }) => {
    const { rerender } = render(tree(layout, page));

    expect(screen.queryByText("Tela")).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();

    rerender(tree(layout, page));
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);

    rerender(tree(page, page));
    expect(screen.getByText("Tela")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });
});
