import { expect, test, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import {
  CIRCUIT_COORDINATOR,
  CIRCUIT_EMPTY_COORDINATOR,
  CONGREGATION_ASSISTANT,
  CONGREGATION_COORDINATOR,
  EVENT_CANCELLED_ID,
  EVENT_CLOSED_ID,
  EVENT_DRAFT_ID,
  type E2eUser,
} from "./support/fixtures";
import { authenticateContext } from "./support/session";
import { THEMES, VIEWPORTS, fitViewportToContent, settleImages } from "./support/visual";

/**
 * Regressao visual do shell novo (SUC-116), nos dois temas e nas tres larguras do
 * responsivo: o Inicio de cada grupo de papel com o evento aberto e, para o circuito, cada
 * estado alternativo do painel (encerrado, rascunho, cancelado e circuito sem evento).
 *
 * O shell e o ponto de maior risco do redesign: uma mudanca nele altera todas as telas ao
 * mesmo tempo, entao a baseline dele e a que mais precisa ser revisada imagem a imagem.
 *
 * Roda so pelo contêiner (`yarn test:visual`), como as demais baselines. O relogio e o fuso
 * ficam fixos (`freezeClock`): "Faltam 16 dias" e "Boa tarde" nao podem mudar de um dia para o
 * outro. A animacao de entrada fica desligada pela configuracao do projeto visual.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

/** A partir daqui o painel mostra as abas (`min-width: 80rem`). */
const DESKTOP_MIN_WIDTH = 1280;

interface Scenario {
  /** Parte do nome do arquivo da baseline. */
  name: string;
  e2eUser: E2eUser;
  /** Evento escolhido no seletor; sem ele, o painel abre no evento atual do circuito. */
  eventId?: string;
  /**
   * O conteudo final do cenario, que so existe com tudo carregado: a captura nao pode pegar o meio
   * do carregamento. `isDesktop` diz se as abas, com os contadores, estao na tela.
   */
  expectSettled: (page: Page, isDesktop: boolean) => Promise<void>;
}

/** O Inicio v1 pronto: a saudacao, que so sai com o dashboard carregado, e o valor esperado. */
async function expectDashboard(page: Page, userName: string, expectedAmount: string): Promise<void> {
  await expect(page.getByRole("heading", { name: `Boa tarde, ${userName}!` })).toBeVisible();
  await expect(page.getByText(expectedAmount, { exact: true }).filter({ visible: true })).toBeVisible();
}

/** O contador de uma aba do desktop, que chega por consulta propria depois do resto da tela. */
async function expectTabCount(page: Page, tab: string, count: number): Promise<void> {
  const tabs = page.getByRole("navigation", { name: "Seções do evento" });

  await expect(tabs.getByRole("link", { name: new RegExp(`^${tab}\\s*${count}$`) })).toBeVisible();
}

const SCENARIOS: readonly Scenario[] = [
  {
    name: "circuito",
    e2eUser: CIRCUIT_COORDINATOR,
    expectSettled: async (page, isDesktop) => {
      await expectDashboard(page, "Marcos Oliveira", "R$ 1.680,00");
      await expect(page.getByText("Vila Mariana").filter({ visible: true })).toBeVisible();
      if (!isDesktop) return;
      await expectTabCount(page, "Passageiros", 42);
      await expectTabCount(page, "Congregações", 2);
    },
  },
  {
    name: "coord-congregacao",
    e2eUser: CONGREGATION_COORDINATOR,
    expectSettled: async (page, isDesktop) => {
      await expectDashboard(page, "Ana Souza", "R$ 960,00");
      await expect(page.getByRole("button", { name: "Finalizar lista" })).toBeVisible();
      if (isDesktop) await expectTabCount(page, "Passageiros", 24);
    },
  },
  {
    name: "assistente-congregacao",
    e2eUser: CONGREGATION_ASSISTANT,
    expectSettled: async (page, isDesktop) => {
      await expectDashboard(page, "Carlos Lima", "R$ 960,00");
      await expect(page.getByRole("button", { name: "Finalizar lista" })).toBeVisible();
      if (isDesktop) await expectTabCount(page, "Passageiros", 24);
    },
  },
  {
    name: "encerrado",
    e2eUser: CIRCUIT_COORDINATOR,
    eventId: EVENT_CLOSED_ID,
    expectSettled: async (page, isDesktop) => {
      await expect(page.getByRole("heading", { name: "Assembleia de Circuito — Outono", level: 3 })).toBeVisible();
      await expect(page.getByText("R$ 1.680,00", { exact: true }).filter({ visible: true })).toBeVisible();
      if (!isDesktop) return;
      await expectTabCount(page, "Passageiros", 42);
      await expectTabCount(page, "Congregações", 2);
    },
  },
  {
    name: "rascunho",
    e2eUser: CIRCUIT_COORDINATOR,
    eventId: EVENT_DRAFT_ID,
    expectSettled: async (page) => {
      await expect(page.getByRole("region", { name: "Evento em rascunho" })).toBeVisible();
      // O item de congregacoes vem do resumo do circuito, consulta propria.
      await expect(page.getByText("2 congregações participam")).toBeVisible();
      // O de onibus vem da ocupacao, que tambem chega depois.
      await expect(page.getByText("Nenhum ônibus cadastrado")).toBeVisible();
    },
  },
  {
    name: "cancelado",
    e2eUser: CIRCUIT_COORDINATOR,
    eventId: EVENT_CANCELLED_ID,
    expectSettled: async (page) => {
      await expect(page.getByRole("region", { name: "Evento cancelado" })).toBeVisible();
      // Os valores vem do resumo financeiro, consulta propria.
      await expect(page.getByText("R$ 1.120", { exact: true })).toBeVisible();
      await expect(page.getByText("Jardim Paulista")).toBeVisible();
    },
  },
  {
    name: "sem-evento",
    e2eUser: CIRCUIT_EMPTY_COORDINATOR,
    expectSettled: async (page) => {
      await expect(page.getByRole("region", { name: "Circuito sem evento" })).toBeVisible();
      await expect(page.getByText("Congresso Regional 2025")).toBeVisible();
      await expect(
        page.getByText("1 congregação · 1 coordenador ativo · 0 convites pendentes").filter({ visible: true }),
      ).toBeVisible();
    },
  },
];

/**
 * Espera o painel assentar: o conteudo final do cenario, nenhum `status` de carregamento e as
 * fontes prontas. Nada de esperar a rede calar: o que importa e o que esta na tela.
 */
async function waitForSettledPanel(page: Page, scenario: Scenario, width: number): Promise<void> {
  await scenario.expectSettled(page, width >= DESKTOP_MIN_WIDTH);
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Deixa o navegador pintar dois quadros depois de a janela mudar de tamanho. A barra de baixo do
 * tablet e uma pilula com sombra e desfoque, e rasterizada no meio da mudanca ela diferia da
 * baseline em tons dos cantos (1 nivel em dezenas de pixels), de vez em quando.
 */
function waitForFrames(page: Page): Promise<void> {
  return page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}

for (const scenario of SCENARIOS) {
  for (const theme of THEMES) {
    for (const viewport of VIEWPORTS) {
      test(`shell novo, ${scenario.name}, tema ${theme}, ${viewport.name}`, async ({ page, context }) => {
        await authenticateContext(context, scenario.e2eUser, { eventId: scenario.eventId, theme });
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await freezeClock(page);

        await page.goto("/dashboard");
        await waitForSettledPanel(page, scenario, viewport.width);
        await settleImages(page);
        await fitViewportToContent(page, viewport.width);
        await waitForFrames(page);

        await expect(page).toHaveScreenshot(`shell-${scenario.name}-${theme}-${viewport.name}.png`);
      });
    }
  }
}
