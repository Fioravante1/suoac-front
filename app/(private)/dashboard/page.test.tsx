import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import DashboardRoute from "./page";

const mocks = vi.hoisted(() => ({ isEnabled: vi.fn() }));
vi.mock("@/shared/feature-flags", () => ({
  isOverviewRedesignEnabled: mocks.isEnabled,
  OverviewRedesignSync: ({ children, isRedesigned }: { children: ReactNode; isRedesigned: boolean }) => (
    <div data-testid="page-decision" data-redesigned={isRedesigned}>
      {children}
    </div>
  ),
}));
vi.mock("@/pages/dashboard", () => ({ DashboardPage: () => <p>Dashboard atual</p> }));
vi.mock("@/pages/dashboard-next", () => ({ DashboardNextPage: () => <p>Visão geral nova</p> }));

// As quatro combinações das flags estão em `overview-redesign.test.ts`, e a falha ao avaliar, em
// `feature-flags.test.ts`: as duas terminam no `true` ou `false` que a fachada recebe aqui.
describe("fachada de /dashboard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mostra só o dashboard atual com a Visão geral nova desligada", async () => {
    mocks.isEnabled.mockResolvedValue(false);
    render(await DashboardRoute());

    expect(screen.getByText("Dashboard atual")).toBeInTheDocument();
    expect(screen.queryByText("Visão geral nova")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-decision")).toHaveAttribute("data-redesigned", "false");
  });

  it("mostra só a Visão geral nova com ela ligada", async () => {
    mocks.isEnabled.mockResolvedValue(true);
    render(await DashboardRoute());

    expect(screen.getByText("Visão geral nova")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard atual")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-decision")).toHaveAttribute("data-redesigned", "true");
  });
});
