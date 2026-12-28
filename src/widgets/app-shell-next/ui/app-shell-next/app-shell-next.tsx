"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { SelectedEventProvider } from "@/features/select-event";
import { LegacyThemeScope } from "@/shared/theme";

import { isRedesignedRoute, useOpenAtPageTop } from "../../model";
import { EventStrip } from "../event-strip";
import { EventSummary } from "../event-summary";
import { PanelTopBar } from "../panel-top-bar";
import { StackedScreenBar } from "../stacked-screen-bar";
import { EventHomeHero } from "../event-home-hero";
import { PanelEventState } from "../panel-event-state";
import { PanelBottomNav } from "../panel-bottom-nav";
import { EventFormHost } from "../event-form-host";

import styles from "./app-shell-next.module.css";

type AppShellNextProps = Readonly<{
  children: ReactNode;
  /** `/dashboard` serve a Visão geral nova. Vem do layout, porque a flag só é avaliada no servidor. */
  isOverviewRedesigned: boolean;
}>;

/**
 * Fronteira cliente da fachada privada: mantém o provider do evento no grafo cliente e
 * deixa o shell e os estados novos fora da contenção clara das telas ainda v1.
 *
 * O respiro do conteúdo é o do `main` do handoff, e vale para as telas v1 e para os estados
 * alternativos do Início. As telas redesenhadas trazem o próprio.
 */
export function AppShellNext({ children, isOverviewRedesigned }: AppShellNextProps) {
  const isRedesigned = isRedesignedRoute(usePathname(), { isOverviewRedesigned });

  useOpenAtPageTop();

  return (
    <SelectedEventProvider>
      <EventFormHost>
        <div className={styles.shell}>
          <EventStrip />
          <EventSummary />
          <PanelTopBar />
          <StackedScreenBar />
          <div className={styles.body}>
            <EventHomeHero />
            <PanelEventState className={styles.content}>
              {isRedesigned ? (
                children
              ) : (
                <LegacyThemeScope>
                  <div className={styles.content}>{children}</div>
                </LegacyThemeScope>
              )}
            </PanelEventState>
          </div>
          <PanelBottomNav />
        </div>
      </EventFormHost>
    </SelectedEventProvider>
  );
}
