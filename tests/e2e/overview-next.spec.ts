import { expect, test, type Page } from "@playwright/test";

import { expectNoBlockingViolations } from "./support/accessibility";
import { freezeClock } from "./support/clock";
import { E2E_API_BASE_URL, E2E_BASE_URL } from "./support/environment";
import {
  CONGREGATION_ASSISTANT,
  CONGREGATION_COORDINATOR,
  EVENT_ADD_BUSES_ID,
  EVENT_CONGREGATION_ID,
  EVENT_OCCUPANCY_DOWN_ID,
  EVENT_OVERVIEW_ID,
  EVENT_SEAT_SWAP_ID,
  EVENT_SEAT_TAKEN_ID,
  EVENT_WITHOUT_BUSES_ID,
  OVERVIEW_COORDINATOR,
  type E2eUser,
} from "./support/fixtures";
import { OVERVIEW_SCENARIOS, openBoarding, openOverviewScenario } from "./support/overview-scenarios";
import { authenticateContext, type AuthenticateOptions } from "./support/session";
import { THEMES, VIEWPORTS, fitViewportToContent } from "./support/visual";

/**
 * A Visão geral nova (SUC-154), que vem com o shell novo (`REDESIGN_APP_SHELL`): a ocupação, o embarque, o cadastro de
 * ônibus, as pendências e a visão da congregação.
 *
 * Os dados vêm de `support/overview-fixtures.mjs`. Quem escreve usa um evento só seu e o devolve ao
 * estado inicial no começo (`resetEvent`); os demais só leem.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

async function resetEvent(page: Page, eventId: string): Promise<void> {
  await page.request.delete(`${E2E_API_BASE_URL}/__e2e-state/${eventId}`);
}

async function openOverview(
  page: Page,
  e2eUser: E2eUser,
  eventId: string,
  options: AuthenticateOptions = {},
): Promise<void> {
  await authenticateContext(page.context(), e2eUser, { eventId, ...options });
  await freezeClock(page);
  await page.goto("/dashboard");
}

function occupancyBlock(page: Page) {
  return page.getByRole("region", { name: "Ocupação dos ônibus" });
}

/** A pendência inteira, com o texto e as ações. */
function attentionItem(page: Page, title: string) {
  return page.getByRole("region", { name: "Precisa da sua atenção" }).getByRole("listitem").filter({ hasText: title });
}

test.describe("ocupação dos ônibus", () => {
  test("troca a página, o filtro e o dia", async ({ page }) => {
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_OVERVIEW_ID);

    const block = occupancyBlock(page);
    const buses = block.getByRole("list", { name: "Ônibus do dia" });
    const filters = block.getByRole("group", { name: "Filtrar ônibus" });
    const days = block.getByRole("group", { name: "Dia do evento" });

    await expect(days.getByRole("button", { name: /Sexta-feira/ })).toHaveAttribute("aria-pressed", "true");
    await expect(block.getByText("1–4 de 8")).toBeVisible();

    await block.getByRole("button", { name: "Próximos ônibus" }).click();
    await expect(block.getByText("5–8 de 8")).toBeVisible();
    await expect(buses.getByRole("img", { name: /^Ônibus 5: 40 de 46 poltronas ocupadas, 6 livres/ })).toBeVisible();

    // O filtro volta à primeira página: os quatro com vaga são justamente os da segunda.
    await filters.getByRole("button", { name: /^Com vagas/ }).click();
    await expect(block.getByText("1–4 de 4")).toBeVisible();
    await expect(buses.getByRole("img")).toHaveCount(4);
    await expect(buses.getByRole("img", { name: /^Ônibus 8: 20 de 46/ })).toBeVisible();

    await filters.getByRole("button", { name: /^Lotados/ }).click();
    await expect(buses.getByRole("img", { name: /^Ônibus 1: 46 de 46/ })).toBeVisible();
    await expect(buses.getByRole("img", { name: /^Ônibus 8:/ })).toHaveCount(0);

    // Trocar o dia volta ao filtro Todos.
    await days.getByRole("button", { name: /Sábado/ }).click();
    await expect(filters.getByRole("button", { name: /^Todos/ })).toHaveAttribute("aria-pressed", "true");
    await expect(block.getByText("1–4 de 6")).toBeVisible();
    await expect(block.getByText("Os 6 ônibus estão lotados. Com mais 1, todos recebem poltrona.")).toBeVisible();

    await days.getByRole("button", { name: /Domingo/ }).click();
    await expect(block.getByRole("heading", { name: "Domingo, 25/10, foi cancelado" })).toBeVisible();
    await expect(buses).toHaveCount(0);
  });

  test("com a ocupação fora do ar, o resto da tela continua e a nova tentativa recupera o bloco", async ({ page }) => {
    await resetEvent(page, EVENT_OCCUPANCY_DOWN_ID);
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_OCCUPANCY_DOWN_ID);

    const block = occupancyBlock(page);
    await expect(block.getByText("Não foi possível carregar a ocupação")).toBeVisible();

    await expect(page.getByRole("group", { name: "Passageiros inscritos" })).toContainText("318");
    await expect(page.getByText("Cidade Alta com 21% pago")).toBeVisible();
    await expect(page.getByRole("region", { name: /^Ranking de pagamento/ })).toContainText("Barão Geraldo");

    await page.request.post(`${E2E_API_BASE_URL}/__e2e-occupancy/${EVENT_OCCUPANCY_DOWN_ID}`);
    await block.getByRole("button", { name: "Tentar novamente" }).click();

    await expect(block.getByRole("list", { name: "Ônibus do dia" })).toBeVisible();
    // O indicador lê a mesma consulta, e volta junto.
    await expect(page.getByRole("group", { name: "Ocupação média" })).toContainText("91%");
  });
});

test.describe("embarque", () => {
  /** Abre o ônibus 5, o primeiro com lugar livre na sexta-feira. */
  async function openFifthBus(page: Page): Promise<void> {
    await occupancyBlock(page).getByRole("button", { name: "Próximos ônibus" }).click();
    await openBoarding(page, 5, true);
  }

  /** Acha Karina Almeida, da poltrona 1, e escolhe a poltrona 44 para ela. */
  async function chooseSeatForKarina(page: Page): Promise<void> {
    const dialog = page.getByRole("dialog", { name: "Ônibus 5, Sexta-feira, 23/10" });

    await dialog.getByRole("button", { name: /^Poltrona 1, Karina A\./ }).click();
    await dialog
      .getByRole("region", { name: "Passageiro da poltrona 1" })
      .getByRole("button", { name: "Trocar poltrona" })
      .click();
    await expect(dialog.getByRole("heading", { name: /poltrona de Karina Almeida/ })).toBeFocused();
    await dialog.getByRole("button", { name: "Poltrona 44, livre" }).click();
    await expect(dialog.getByRole("region", { name: "Confirmar a troca" })).toContainText("Continua no ônibus 5");
  }

  test("busca, filtra quem deve e troca a poltrona", async ({ page }) => {
    await resetEvent(page, EVENT_SEAT_SWAP_ID);
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_SEAT_SWAP_ID);
    await openFifthBus(page);

    const dialog = page.getByRole("dialog", { name: "Ônibus 5, Sexta-feira, 23/10" });
    const passengers = dialog.getByRole("region", { name: "Passageiros", exact: true });
    const rows = passengers.getByRole("list").getByRole("button");
    await expect(rows).toHaveCount(40);

    await passengers.getByRole("searchbox", { name: "Buscar neste ônibus" }).fill("karina almeida");
    await expect(rows).toHaveCount(1);
    await passengers.getByRole("searchbox").fill("");

    const openPayments = passengers.getByRole("button", { name: /^Pagamento em aberto/ });
    await openPayments.click();
    await expect(openPayments).toHaveAttribute("aria-pressed", "true");
    await expect(rows.filter({ hasText: /Pago$|Isento$/ })).toHaveCount(0);
    await expect(rows.first()).toBeVisible();

    await chooseSeatForKarina(page);
    await dialog.getByRole("button", { name: "Confirmar troca" }).click();

    await expect(page.getByText("Karina Almeida está na poltrona 44 do ônibus 5")).toBeVisible();
    await expect(dialog.getByRole("button", { name: /^Poltrona 44, Karina A\./ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Poltrona 1, livre" })).toBeDisabled();

    await dialog.getByRole("button", { name: "Voltar ao painel" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Passageiros do ônibus 5" })).toBeFocused();
  });

  test("avisa quando outra pessoa ocupou a poltrona e deixa escolher outra", async ({ page }) => {
    await resetEvent(page, EVENT_SEAT_TAKEN_ID);
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_SEAT_TAKEN_ID);
    await openFifthBus(page);
    await chooseSeatForKarina(page);

    const dialog = page.getByRole("dialog", { name: "Ônibus 5, Sexta-feira, 23/10" });
    await dialog.getByRole("button", { name: "Confirmar troca" }).click();

    const notice = dialog.getByRole("alert");
    await expect(notice).toContainText("A poltrona 44 acabou de ser ocupada");
    await expect(notice).toContainText("Karina Almeida continua na poltrona 1.");
    // A troca segue com a mesma pessoa, e a planta já veio recarregada.
    await expect(dialog.getByRole("heading", { name: /poltrona de Karina Almeida/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Poltrona 44, ocupada" })).toBeDisabled();

    await dialog.getByRole("button", { name: "Poltrona 45, livre" }).click();
    await dialog.getByRole("button", { name: "Confirmar troca" }).click();

    await expect(page.getByText("Karina Almeida está na poltrona 45 do ônibus 5")).toBeVisible();
  });
});

test.describe("adicionar ônibus", () => {
  test("cadastra num evento sem nenhum e a ocupação aparece", async ({ page }) => {
    await resetEvent(page, EVENT_ADD_BUSES_ID);
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_ADD_BUSES_ID);

    const block = occupancyBlock(page);
    await expect(block.getByRole("heading", { name: "Nenhum ônibus na sexta-feira" })).toBeVisible();
    await block.getByRole("button", { name: "Adicionar ônibus" }).click();

    const dialog = page.getByRole("dialog", { name: "Adicionar ônibus" });
    // Abre no dia da tela; o sábado entra junto, e o domingo fica de fora.
    await expect(dialog.getByRole("checkbox", { name: /Sexta/ })).toBeChecked();
    await dialog.getByRole("checkbox", { name: /Sábado/ }).check();
    await dialog.getByRole("textbox", { name: "Quantidade" }).fill("7");

    const preview = dialog.getByRole("list", { name: "Como fica cada dia" }).getByRole("listitem");
    await expect(preview.nth(0)).toContainText("96%");
    await expect(preview.nth(1)).toContainText("91%");
    await expect(preview.nth(2)).toContainText("sem ocupação");

    await dialog.getByRole("button", { name: "Adicionar 14 ônibus" }).click();

    await expect(page.getByText("14 ônibus adicionados.")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(block.getByText("1–4 de 7")).toBeVisible();
    await expect(block.getByText("312 de 322 ocupados · 96%")).toBeVisible();
    await expect(page.getByRole("group", { name: "Ocupação média" })).toContainText("94%");
  });

  test("a falha fica no modal, com o que foi preenchido", async ({ page }) => {
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_WITHOUT_BUSES_ID);
    await occupancyBlock(page).getByRole("button", { name: "Adicionar ônibus" }).click();

    const dialog = page.getByRole("dialog", { name: "Adicionar ônibus" });
    await dialog.getByRole("textbox", { name: "Quantidade" }).fill("3");
    await dialog.getByRole("textbox", { name: /^Empresa/ }).fill("Viação Cometa");
    await dialog.getByRole("button", { name: "Adicionar 3 ônibus" }).click();

    await expect(dialog.getByRole("alert")).toContainText("Não foi possível confirmar o cadastro.");
    await expect(dialog.getByRole("textbox", { name: "Quantidade" })).toHaveValue("3");
    await expect(dialog.getByRole("textbox", { name: /^Empresa/ })).toHaveValue("Viação Cometa");
    await expect(dialog.getByRole("checkbox", { name: /Sexta/ })).toBeChecked();
    // Com os números recarregados, dá para tentar de novo.
    await expect(dialog.getByRole("button", { name: "Adicionar 3 ônibus" })).toBeEnabled();
  });
});

test.describe("pendências", () => {
  test("mostra quem está sem poltrona e segue para o cadastro de ônibus no dia certo", async ({ page }) => {
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_OVERVIEW_ID);

    await attentionItem(page, "18 passageiros sem poltrona no sábado")
      .getByRole("button", { name: "Ver passageiros" })
      .click();

    const waitingList = page.getByRole("dialog", { name: "Sem poltrona · Sábado" });
    await expect(waitingList.getByRole("list", { name: "Passageiros sem poltrona" }).getByRole("listitem")).toHaveCount(
      18,
    );

    await waitingList.getByRole("button", { name: "Adicionar ônibus" }).click();

    const addBuses = page.getByRole("dialog", { name: "Adicionar ônibus" });
    await expect(waitingList).toHaveCount(0);
    await expect(addBuses.getByRole("checkbox", { name: /Sábado/ })).toBeChecked();
    await expect(addBuses.getByRole("checkbox", { name: /Sexta/ })).not.toBeChecked();
    await expect(addBuses.getByRole("checkbox", { name: /Domingo/ })).toBeDisabled();
  });

  test("leva dos pagamentos pendentes ao Financeiro", async ({ page }) => {
    await openOverview(page, OVERVIEW_COORDINATOR, EVENT_OVERVIEW_ID);

    await attentionItem(page, "71 pagamentos pendentes").getByRole("link", { name: "Ver pendentes" }).click();

    await expect(page).toHaveURL(`${E2E_BASE_URL}/financial`);
    await expect(page.getByRole("heading", { name: "Financeiro", exact: true })).toBeVisible();
  });
});

test.describe("visão da congregação", () => {
  test("o coordenador vê os números da congregação e gerencia a equipe", async ({ page }) => {
    await openOverview(page, CONGREGATION_COORDINATOR, EVENT_CONGREGATION_ID);

    const indicators = page.getByRole("region", { name: "Indicadores da congregação" });
    // Só os 24 dela, e não os 42 do evento.
    await expect(indicators.getByRole("group", { name: "Inscritos", exact: true })).toContainText("24");
    await expect(indicators.getByRole("group", { name: "Lugares livres no circuito" })).toContainText("4");
    await expect(page.getByRole("region", { name: "Passageiros da congregação" }).getByRole("listitem")).toHaveCount(6);
    await expect(occupancyBlock(page)).toHaveCount(0);
    await expect(page.getByText(/^Você é assistente/)).toHaveCount(0);

    await page.getByRole("link", { name: "Gerenciar a equipe" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/team`);
  });

  test("o assistente vê os mesmos números, com o aviso do que não lhe cabe", async ({ page }) => {
    await openOverview(page, CONGREGATION_ASSISTANT, EVENT_CONGREGATION_ID);

    await expect(page.getByRole("group", { name: "Inscritos", exact: true })).toContainText("24");
    await expect(page.getByText(/^Você é assistente.*Finalizar a lista fica com Ana Souza/)).toBeVisible();
    await expect(page.getByRole("region", { name: "Equipe" })).toContainText("Carlos Lima");
    await expect(page.getByRole("link", { name: "Gerenciar a equipe" })).toHaveCount(0);
  });
});

test("com REDESIGN_APP_SHELL desligada, o dashboard atual continua no ar", async ({ page }) => {
  await openOverview(page, OVERVIEW_COORDINATOR, EVENT_OVERVIEW_ID, { appShell: false });

  await expect(page.getByRole("heading", { name: "Boa tarde, Marcos Oliveira!" })).toBeVisible();
  await expect(page.getByText("R$ 12.160,00", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(occupancyBlock(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Precisa da sua atenção" })).toHaveCount(0);
});

test.describe("acessibilidade", () => {
  for (const scenario of OVERVIEW_SCENARIOS) {
    for (const theme of THEMES) {
      for (const viewport of VIEWPORTS) {
        test(`${scenario.name}, tema ${theme}, ${viewport.name}`, async ({ page }) => {
          // No meio de uma animação de entrada, o axe mede o contraste da cor de passagem.
          await page.emulateMedia({ reducedMotion: "reduce" });
          const { isDesktop } = await openOverviewScenario(page, scenario, theme, viewport);
          // Com a página rolada sob o modal, a regra de contraste do axe quebra. Na altura do conteúdo
          // nada rola, e a planta do ônibus aparece inteira.
          await fitViewportToContent(page, viewport.width);
          await scenario.openModal?.(page, isDesktop);

          await expectNoBlockingViolations(page);
        });
      }
    }
  }
});
