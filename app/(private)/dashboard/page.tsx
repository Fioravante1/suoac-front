import { DashboardPage } from "@/pages/dashboard";
import { DashboardNextPage } from "@/pages/dashboard-next";
import { redesignAppShellFlag, ShellRedesignSync } from "@/shared/feature-flags";

// Fachada até o corte do shell no SUC-114. A Visão geral nova depende do evento selecionado, que só o
// shell novo fornece: por isso a flag dele escolhe a tela.
export default async function DashboardRoute() {
  const isRedesigned = await redesignAppShellFlag();

  return (
    <ShellRedesignSync isRedesigned={isRedesigned}>
      {isRedesigned ? <DashboardNextPage /> : <DashboardPage />}
    </ShellRedesignSync>
  );
}
