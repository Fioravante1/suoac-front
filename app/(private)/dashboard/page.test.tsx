import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import DashboardRoute from "./page";

const mocks = vi.hoisted(() => ({ flag: vi.fn() }));
vi.mock("@/shared/feature-flags", () => ({
  redesignAppShellFlag: mocks.flag,
  ShellRedesignSync: ({ children, isRedesigned }: { children: ReactNode; isRedesigned: boolean }) => (
    <div data-testid="page-decision" data-redesigned={isRedesigned}>
      {children}
    </div>
  ),
}));
vi.mock("@/pages/dashboard", () => ({ DashboardPage: () => <p>Dashboard atual</p> }));
vi.mock("@/pages/dashboard-next", () => ({ DashboardNextPage: () => <p>Visão geral nova</p> }));

// A falha ao avaliar a flag está em `feature-flags.test.ts`: ela termina no `false` que a fachada recebe aqui.
describe("fachada de /dashboard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mostra só o dashboard atual com o shell novo desligado", async () => {
    mocks.flag.mockResolvedValue(false);
    render(await DashboardRoute());

    expect(screen.getByText("Dashboard atual")).toBeInTheDocument();
    expect(screen.queryByText("Visão geral nova")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-decision")).toHaveAttribute("data-redesigned", "false");
  });

  it("mostra só a Visão geral nova com o shell novo ligado", async () => {
    mocks.flag.mockResolvedValue(true);
    render(await DashboardRoute());

    expect(screen.getByText("Visão geral nova")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard atual")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-decision")).toHaveAttribute("data-redesigned", "true");
  });
});
