import type { ReactNode } from "react";

import { isOverviewRedesignEnabled, OverviewRedesignProvider, redesignAppShellFlag } from "@/shared/feature-flags";
import { SessionGuard } from "@/shared/auth";
import { LegacyThemeScope } from "@/shared/theme";
import { AppShell } from "@/widgets/app-shell";
import { AppShellNext } from "@/widgets/app-shell-next";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const [useNewShell, isOverviewRedesigned] = await Promise.all([redesignAppShellFlag(), isOverviewRedesignEnabled()]);

  // A guarda fica fora do shell novo: no Início, o PanelEventState troca o conteúdo pelos
  // estados sem evento, rascunho e cancelado, e a levaria junto.
  if (useNewShell) {
    return (
      <OverviewRedesignProvider isRedesigned={isOverviewRedesigned}>
        <SessionGuard />
        <AppShellNext isOverviewRedesigned={isOverviewRedesigned}>{children}</AppShellNext>
      </OverviewRedesignProvider>
    );
  }

  // O ramo legado preserva a contenção da casca inteira até o corte no SUC-114.
  return (
    <OverviewRedesignProvider isRedesigned={isOverviewRedesigned}>
      <LegacyThemeScope>
        <AppShell>
          <SessionGuard />
          {children}
        </AppShell>
      </LegacyThemeScope>
    </OverviewRedesignProvider>
  );
}
