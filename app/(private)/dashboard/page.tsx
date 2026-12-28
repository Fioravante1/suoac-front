import { DashboardPage } from "@/pages/dashboard";
import { DashboardNextPage } from "@/pages/dashboard-next";
import { isOverviewRedesignEnabled, OverviewRedesignSync } from "@/shared/feature-flags";

// Fachada até o corte no SUC-155.
export default async function DashboardRoute() {
  const isRedesigned = await isOverviewRedesignEnabled();

  return (
    <OverviewRedesignSync isRedesigned={isRedesigned}>
      {isRedesigned ? <DashboardNextPage /> : <DashboardPage />}
    </OverviewRedesignSync>
  );
}
