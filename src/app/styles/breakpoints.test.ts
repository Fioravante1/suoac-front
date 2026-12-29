import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { camelToKebab, extractDeclarationsOf, loadCss } from "@/shared/theme-testing";

import { themeTokens } from "./theme-tokens";

/**
 * `@media` nao le `var()`, entao os CSS Modules repetem as larguras de corte do
 * web responsivo (SUC-83) como numero. Este teste e o portao automatico no
 * `yarn run check` que impede mobile-first de ser quebrado ou um corte
 * inventado entrar em qualquer CSS novo de `src/` ou `app/` (SUC-134).
 */
const declarations = extractDeclarationsOf(loadCss("app/globals.css"), ":root");

const declaredBreakpoints: string[] = Object.values(themeTokens.breakpoint);

const { tablet, desktop, desktopWide, panelDesktop } = themeTokens.breakpoint;

/** Telas de acesso: desktop a partir de 1024px. */
const ACCESS_BREAKPOINTS = [tablet, desktop, desktopWide];

/** Painel (area logada, Fatia 2): desktop a partir de 1280px. */
const PANEL_BREAKPOINTS = [tablet, panelDesktop];

/**
 * Cada diretorio responsivo e os cortes da area a que pertence. Um corte de
 * outra area seria um layout que ninguem desenhou: o login cortando em 1280px,
 * ou o painel em 1024px.
 */
const RESPONSIVE_DIRECTORIES: ReadonlyArray<[string, readonly string[]]> = [
  ["src/widgets/auth-shell", ACCESS_BREAKPOINTS],
  ["src/pages/login", ACCESS_BREAKPOINTS],
  ["src/pages/reset-password", ACCESS_BREAKPOINTS],
  ["src/pages/accept-invitation", ACCESS_BREAKPOINTS],
  ["src/shared/ui/password-strength-meter", ACCESS_BREAKPOINTS],
  ["src/shared/ui/checkbox", ACCESS_BREAKPOINTS],
  ["src/shared/ui/theme-toggle", ACCESS_BREAKPOINTS],
  ["src/shared/ui/modal-next", PANEL_BREAKPOINTS],
  ["src/widgets/app-shell-next", PANEL_BREAKPOINTS],
  ["src/features/event-form-next", PANEL_BREAKPOINTS],
  ["src/features/my-profile", PANEL_BREAKPOINTS],
  ["src/features/event/add-buses", PANEL_BREAKPOINTS],
  ["src/pages/team", PANEL_BREAKPOINTS],
  ["src/entities/bus", PANEL_BREAKPOINTS],
  ["src/widgets/bus-occupancy", PANEL_BREAKPOINTS],
  ["src/widgets/bus-boarding-modal", PANEL_BREAKPOINTS],
  ["src/shared/ui/panel-action", PANEL_BREAKPOINTS],
  ["src/pages/dashboard-next", PANEL_BREAKPOINTS],
];

/**
 * Arquivos v1 legados anteriores ao SUC-83 que ainda usam cortes antigos
 * (`48rem`, `56rem`, `768px`, `max-width`). A lista e congelada e so pode
 * encolher: qualquer arquivo novo ou redesenhado fora dela falha o `check`.
 */
const LEGACY_BREAKPOINT_FILES: ReadonlySet<string> = new Set([
  "src/features/enroll-passenger/ui/enroll-passenger-modal/enroll-passenger-modal.module.css",
  "src/features/event/create-event/ui/create-event-form-modal/create-event-form-modal.module.css",
  "src/features/event/update-event/ui/update-event-form-modal/update-event-form-modal.module.css",
  "src/features/register-payment/ui/passenger-payments-modal/passenger-payments-modal.module.css",
  "src/features/update-event-day/ui/update-event-day-form-modal/update-event-day-form-modal.module.css",
  "src/pages/congregations/ui/congregation-table/congregation-table.module.css",
  "src/pages/dashboard/ui/dashboard-skeleton/dashboard-skeleton.module.css",
  "src/pages/dashboard/ui/dashboard-stats-grid/dashboard-stats-grid.module.css",
  "src/pages/dashboard/ui/event-hero-card/event-hero-card.module.css",
  "src/pages/event-detail/ui/event-detail-page.module.css",
  "src/pages/event-detail/ui/event-detail-skeleton/event-detail-skeleton.module.css",
  "src/pages/events/ui/events-page.module.css",
  "src/pages/passengers/ui/passenger-table/passenger-table.module.css",
  "src/pages/passengers/ui/passengers-page.module.css",
  "src/shared/ui/error-state/error-state.module.css",
  "src/shared/ui/info-card/info-card.module.css",
  "src/shared/ui/page-header/page-header.module.css",
  "src/shared/ui/skeleton/skeleton.module.css",
  "src/shared/ui/toast/toaster.module.css",
  "src/widgets/app-shell/ui/app-shell/app-shell.module.css",
  "src/widgets/event-enrollments/ui/event-enrollments-section/event-enrollments-section.module.css",
  "src/widgets/financial-passengers/ui/financial-passengers-table/financial-passengers-table.module.css",
  "src/widgets/financial-summary/ui/financial-summary-cards/financial-summary-cards.module.css",
]);

interface BreakpointViolation {
  file: string;
  condition: string;
}

const WIDTH_CONDITION_PATTERNS = [
  /\(\s*(min|max)-width:\s*([\d.]+)(\w+)\s*\)/g,
  /\(\s*width\s*(<=?|>=?)\s*([\d.]+)(\w+)\s*\)/g,
  /\(\s*([\d.]+)(\w+)\s*(<=?|>=?)\s*width\s*\)/g,
];

function cssFilesUnder(directory: string, suffix: ".module.css" | ".css"): string[] {
  return readdirSync(join(process.cwd(), directory), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(suffix))
    .map((file) => join(directory, file));
}

function findViolationsInFile(file: string, allowed: readonly string[]): BreakpointViolation[] {
  const css = loadCss(file);
  const minMaxMatches = [...css.matchAll(WIDTH_CONDITION_PATTERNS[0])].filter(
    ([, kind, value, unit]) => kind !== "min" || !allowed.includes(`${value}${unit}`),
  );
  const rangeRightMatches = [...css.matchAll(WIDTH_CONDITION_PATTERNS[1])].filter(
    ([, operator, value, unit]) => operator !== ">=" || !allowed.includes(`${value}${unit}`),
  );
  const rangeLeftMatches = [...css.matchAll(WIDTH_CONDITION_PATTERNS[2])].filter(
    ([, value, unit, operator]) => operator !== "<=" || !allowed.includes(`${value}${unit}`),
  );

  return [...minMaxMatches, ...rangeRightMatches, ...rangeLeftMatches].map(([condition]) => ({
    file,
    condition,
  }));
}

describe("larguras de corte do web responsivo", () => {
  it.each(Object.entries(themeTokens.breakpoint))("espelha %s do CSS no TypeScript", (name, value) => {
    expect(declarations.get(`--suoac-breakpoint-${camelToKebab(name)}`)).toBe(value);
  });

  it("declara os cortes do menor para o maior", () => {
    const widths = declaredBreakpoints.map((value) => Number.parseFloat(value));
    const ascending = widths.toSorted((left, right) => left - right);

    expect(widths).toEqual(ascending);
    expect(new Set(widths).size).toBe(widths.length);
  });

  it.each(RESPONSIVE_DIRECTORIES)("so usa os cortes da sua area nos CSS Modules de %s", (directory, allowed) => {
    const violations = cssFilesUnder(directory, ".module.css").flatMap((file) => findViolationsInFile(file, allowed));

    expect(violations).toEqual([]);
  });

  it("bloqueia max-width e cortes fora dos tokens em todo CSS novo de src/ e app/", () => {
    const allCssFiles = [...cssFilesUnder("src", ".css"), ...cssFilesUnder("app", ".css")].filter(
      (file) => !LEGACY_BREAKPOINT_FILES.has(file),
    );

    const violations = allCssFiles.flatMap((file) => findViolationsInFile(file, declaredBreakpoints));

    expect(violations).toEqual([]);
  });

  it("remove da lista legada arquivos que foram apagados ou ja migrados", () => {
    const staleLegacyFiles = [...LEGACY_BREAKPOINT_FILES].filter((file) => {
      if (!existsSync(join(process.cwd(), file))) return true;
      return findViolationsInFile(file, declaredBreakpoints).length === 0;
    });

    expect(staleLegacyFiles).toEqual([]);
  });
});
