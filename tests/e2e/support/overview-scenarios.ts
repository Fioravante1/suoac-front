import { expect, type Page } from "@playwright/test";

import { freezeClock } from "./clock";
import {
  CONGREGATION_COORDINATOR,
  EVENT_CONGREGATION_ID,
  EVENT_OVERVIEW_ID,
  EVENT_WITHOUT_BUSES_ID,
  OVERVIEW_COORDINATOR,
  type E2eUser,
} from "./fixtures";
import { authenticateContext } from "./session";
import { type THEMES, type VIEWPORTS } from "./visual";

/** A partir daqui a Visão geral monta a versão de desktop (`min-width: 80rem`). */
const DESKTOP_MIN_WIDTH = 1280;

type Theme = (typeof THEMES)[number];
type Viewport = (typeof VIEWPORTS)[number];

export interface OverviewScenario {
  /** Parte do nome do arquivo da baseline. */
  name: string;
  e2eUser: E2eUser;
  eventId: string;
  /** Tudo carregado: cada bloco busca sozinho, e a captura não pode pegar o meio do caminho. */
  expectSettled: (page: Page, isDesktop: boolean) => Promise<void>;
  /** Abre o modal do cenário, com a página já assentada. */
  openModal?: (page: Page, isDesktop: boolean) => Promise<void>;
}

/** O contador da aba chega por consulta própria, depois do resto da tela. */
async function expectTabCount(page: Page, tab: string, count: number): Promise<void> {
  const tabs = page.getByRole("navigation", { name: "Seções do evento" });

  await expect(tabs.getByRole("link", { name: new RegExp(`^${tab}\\s*${count}$`) })).toBeVisible();
}

/** O que a Visão geral do circuito mostra com ou sem ônibus: indicadores, pendências e ranking. */
async function expectCircuitBlocks(page: Page, isDesktop: boolean): Promise<void> {
  await expect(page.getByRole("group", { name: "Passageiros inscritos" })).toContainText("11 de 12 congregações");
  await expect(page.getByRole("group", { name: "Recebido" })).toContainText("R$ 8.780");
  await expect(page.getByText("Cidade Alta com 21% pago")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver as 12 congregações" })).toBeVisible();
  if (!isDesktop) return;
  await expectTabCount(page, "Passageiros", 318);
  await expectTabCount(page, "Congregações", 12);
}

async function expectOverviewWithBuses(page: Page, isDesktop: boolean): Promise<void> {
  await expectCircuitBlocks(page, isDesktop);
  await expect(page.getByRole("group", { name: "Ocupação média" })).toContainText("91%");
  await expect(page.getByRole("list", { name: "Ônibus do dia" })).toBeVisible();
  if (isDesktop) await expectTabCount(page, "Ônibus", 8);
}

/** Abre o embarque: no desktop pelo botão sob a planta; no celular e no tablet, pelo cartão. */
export async function openBoarding(page: Page, busNumber: number, isDesktop: boolean): Promise<void> {
  const buses = page.getByRole("list", { name: "Ônibus do dia" });
  const opener = isDesktop
    ? buses.getByRole("button", { name: `Passageiros do ônibus ${busNumber}`, exact: true })
    : buses.getByRole("button", { name: new RegExp(`^Ônibus ${busNumber}\\b`) });

  await opener.click();
  await expect(page.getByRole("group", { name: `Planta do ônibus ${busNumber}` })).toBeVisible();
}

export const OVERVIEW_SCENARIOS: readonly OverviewScenario[] = [
  {
    name: "circuito",
    e2eUser: OVERVIEW_COORDINATOR,
    eventId: EVENT_OVERVIEW_ID,
    expectSettled: expectOverviewWithBuses,
  },
  {
    name: "sem-onibus",
    e2eUser: OVERVIEW_COORDINATOR,
    eventId: EVENT_WITHOUT_BUSES_ID,
    expectSettled: async (page, isDesktop) => {
      await expectCircuitBlocks(page, isDesktop);
      await expect(page.getByRole("heading", { name: "Nenhum ônibus na sexta-feira" })).toBeVisible();
      await expect(page.getByRole("group", { name: "Ocupação média" })).toContainText("Nenhum ônibus cadastrado");
    },
  },
  {
    name: "embarque",
    e2eUser: OVERVIEW_COORDINATOR,
    eventId: EVENT_OVERVIEW_ID,
    expectSettled: expectOverviewWithBuses,
    // O 5 tem as quatro situações de pagamento e poltronas livres; no desktop, fica na segunda página.
    openModal: async (page, isDesktop) => {
      if (isDesktop) await page.getByRole("button", { name: "Próximos ônibus" }).click();
      await openBoarding(page, 5, isDesktop);
    },
  },
  {
    name: "adicionar-onibus",
    e2eUser: OVERVIEW_COORDINATOR,
    eventId: EVENT_OVERVIEW_ID,
    expectSettled: expectOverviewWithBuses,
    openModal: async (page) => {
      await page.getByRole("button", { name: "Adicionar ônibus, Sexta-feira, 23/10" }).click();

      const dialog = page.getByRole("dialog", { name: "Adicionar ônibus" });
      // O botão só libera com os números recarregados, e é o último a mudar.
      await expect(dialog.getByRole("button", { name: "Adicionar 1 ônibus" })).toBeEnabled();
      await expect(dialog.getByRole("list", { name: "Como fica cada dia" })).toBeVisible();
    },
  },
  {
    name: "congregacao",
    e2eUser: CONGREGATION_COORDINATOR,
    eventId: EVENT_CONGREGATION_ID,
    expectSettled: async (page, isDesktop) => {
      await expect(page.getByRole("group", { name: "Inscritos", exact: true })).toContainText("24");
      await expect(page.getByRole("group", { name: /^Lugares livres/ })).toContainText("na sexta-feira");
      await expect(page.getByRole("link", { name: "Ver os 24" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Gerenciar a equipe" })).toBeVisible();
      await expect(page.getByText("Carlos Lima")).toBeVisible();
      await expect(page.getByRole("button", { name: "Finalizar lista" })).toBeVisible();
      if (isDesktop) await expectTabCount(page, "Passageiros", 24);
    },
  },
];

/** Abre a Visão geral do cenário e espera a página assentar. O modal fica com quem chama. */
export async function openOverviewScenario(
  page: Page,
  { e2eUser, eventId, expectSettled }: OverviewScenario,
  theme: Theme,
  { width, height }: Pick<Viewport, "width" | "height">,
): Promise<{ isDesktop: boolean }> {
  const isDesktop = width >= DESKTOP_MIN_WIDTH;

  await authenticateContext(page.context(), e2eUser, { eventId, theme, overview: true });
  await page.setViewportSize({ width, height });
  await freezeClock(page);
  await page.goto("/dashboard");
  await expectSettled(page, isDesktop);
  await page.evaluate(() => document.fonts.ready);

  return { isDesktop };
}
