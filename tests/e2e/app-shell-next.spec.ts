import { expect, test, type Locator, type Page } from "@playwright/test";

import { E2E_API_BASE_URL, E2E_BASE_URL } from "./support/environment";
import { freezeClock } from "./support/clock";
import {
  CIRCUIT_COORDINATOR,
  CIRCUIT_EMPTY_COORDINATOR,
  CONGREGATION_ASSISTANT,
  CONGREGATION_COORDINATOR,
  EVENT_E2E_CLOSE_ID,
  EVENT_E2E_FINALIZE_ID,
  EVENT_OPEN_ID,
  type E2eUser,
} from "./support/fixtures";
import { authenticateContext, type AuthenticateOptions } from "./support/session";

/**
 * O shell novo (SUC-115), atras de `REDESIGN_APP_SHELL`: faixa do evento, resumo, abas,
 * barra de baixo e tela Mais (SUC-116).
 *
 * A sessao e aberta direto nos cookies: o login tem a suite dele. Os dados vem da API
 * simulada (`support/mock-api-server.mjs`), porque Server Components e Server Actions
 * chamam a API a partir do servidor, onde `page.route` nao alcanca.
 *
 * O que as telas v1 fazem por dentro (passageiros, financeiro, congregacoes) ja tem teste
 * proprio; aqui so interessa que cada rota abre dentro do shell, com a navegacao certa.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

const MOBILE = { width: 390, height: 844 };

async function openShell(page: Page, e2eUser: E2eUser, path: string, options: AuthenticateOptions = {}): Promise<void> {
  await authenticateContext(page.context(), e2eUser, options);
  await freezeClock(page);
  await page.goto(path);
}

/** O que só a Visão geral nova do circuito mostra. */
function overviewScreen(page: Page) {
  return page.getByRole("region", { name: "Precisa da sua atenção" });
}

/** O resumo do evento do desktop, identificado pelo titulo. */
function eventSummary(page: Page, title: string) {
  return page.getByRole("region", { name: title });
}

async function switchEvent(page: Page, title: string): Promise<void> {
  await page
    .getByRole("banner")
    .getByRole("button", { expanded: false, name: /Congresso|Assembleia/ })
    .click();
  await page.getByRole("menuitemradio", { name: new RegExp(title) }).click();
}

test.describe("troca de evento", () => {
  test("troca o evento e o painel inteiro acompanha, com a escolha guardada", async ({ page }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard");

    await expect(eventSummary(page, "Congresso Regional 2026")).toBeVisible();
    await expect(page.getByText("Faltam 16 dias").filter({ visible: true })).toBeVisible();
    await expect(overviewScreen(page)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do evento" })).toBeVisible();

    await switchEvent(page, "Assembleia de Circuito — Outono");

    await expect(eventSummary(page, "Assembleia de Circuito — Outono")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reabrir inscrições" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Passageiros inscritos" })).toContainText("42");

    // A escolha vai para o cookie `suoac-event`: depois de recarregar, o evento continua o mesmo.
    await page.reload();
    await expect(eventSummary(page, "Assembleia de Circuito — Outono")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reabrir inscrições" })).toBeVisible();
  });

  test("mostra o rascunho sem abas e o cancelado com os efeitos do cancelamento", async ({ page }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard");
    await expect(eventSummary(page, "Congresso Regional 2026")).toBeVisible();

    await switchEvent(page, "Assembleia Especial 2027");

    await expect(page.getByRole("heading", { name: "Falta pouco para publicar" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Publicar e abrir inscrições" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do evento" })).toHaveCount(0);

    await switchEvent(page, "Assembleia de Inverno 2026");

    await expect(page.getByRole("region", { name: "Evento cancelado" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cancelado em 02/10 por Marcos Oliveira" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do evento" })).toHaveCount(0);
  });

  test("cadastra ônibus pelo checklist do rascunho e devolve o foco ao botão", async ({ page }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard");
    await switchEvent(page, "Assembleia Especial 2027");

    // Dentro do rascunho: ate a troca terminar, a Visao geral do evento anterior tem botoes com o mesmo nome.
    const opener = page
      .getByRole("region", { name: "Evento em rascunho" })
      .getByRole("button", { name: "Adicionar ônibus", exact: true });
    await opener.click();

    const dialog = page.getByRole("dialog", { name: "Adicionar ônibus" });
    // Evento de um dia só: ele já vem marcado.
    await expect(dialog.getByRole("checkbox", { name: /Sábado/ })).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();

    await opener.click();
    await dialog.getByRole("button", { name: "Aumentar a quantidade" }).click();
    await dialog.getByRole("button", { name: "Adicionar 2 ônibus" }).dblclick();

    await expect(page.getByText("2 ônibus adicionados.")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Evento em rascunho" })).toContainText("2 ônibus · 92 lugares");
    await expect(opener).toBeFocused();
  });

  test("o circuito sem evento convida a criar um e lista os eventos anteriores", async ({ page }) => {
    await openShell(page, CIRCUIT_EMPTY_COORDINATOR, "/dashboard");

    await expect(page.getByRole("region", { name: "Circuito sem evento" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nenhum evento em andamento" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Eventos anteriores" })).toContainText("Congresso Regional 2025");
    await expect(page.getByRole("navigation", { name: "Seções do evento" })).toHaveCount(0);
  });
});

test.describe("inscrições", () => {
  test("encerra as inscrições pela confirmação e reabre", async ({ page, request }) => {
    await request.delete(`${E2E_API_BASE_URL}/__e2e-state/${EVENT_E2E_CLOSE_ID}`);
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard", { eventId: EVENT_E2E_CLOSE_ID });

    // Escreve-se so no evento exclusivo deste teste: confirma que e ele que esta na tela.
    await expect(eventSummary(page, "Congresso de Primavera (encerramento)")).toBeVisible();

    await page.getByRole("button", { name: "Encerrar inscrições" }).click();

    const dialog = page.getByRole("dialog", { name: "Encerrar inscrições agora?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Encerrar inscrições" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Reabrir inscrições" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Encerrar inscrições" })).toHaveCount(0);

    await page.getByRole("button", { name: "Reabrir inscrições" }).click();

    await expect(page.getByRole("button", { name: "Encerrar inscrições" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reabrir inscrições" })).toHaveCount(0);
  });
});

test.describe("navegação do circuito", () => {
  test("percorre todas as abas no desktop", async ({ page }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard");

    const tabs = page.getByRole("navigation", { name: "Seções do evento" });
    // Cada aba, a rota dela e o que so a tela dela mostra: prova que a rota abriu e nao caiu no erro da fronteira.
    const sections = [
      {
        name: /^Visão geral/,
        path: "/dashboard",
        screen: overviewScreen(page),
      },
      {
        name: /^Passageiros/,
        path: `/events/${EVENT_OPEN_ID}`,
        screen: page.getByRole("heading", { name: "Congresso Regional 2026", level: 1 }),
      },
      {
        name: /^Financeiro/,
        path: "/financial",
        screen: page.getByRole("heading", { name: "Financeiro", exact: true }),
      },
      {
        name: /^Congregações/,
        path: "/congregations",
        screen: page.getByRole("heading", { name: "Congregações", exact: true }),
      },
      { name: /^Ônibus/, path: "/buses", screen: page.getByRole("heading", { name: "Ônibus", exact: true }) },
      {
        name: /^Listas e exportações/,
        path: "/lists",
        screen: page.getByRole("heading", { name: "Listas e exportações", exact: true }),
      },
    ];

    await expect(tabs.getByRole("link")).toHaveCount(sections.length);

    for (const section of sections) {
      const tab = tabs.getByRole("link", { name: section.name });

      await tab.click();

      await expect(page).toHaveURL(new RegExp(`${E2E_BASE_URL}${section.path}(#.*)?$`));
      await expect(tab).toHaveAttribute("aria-current", "page");
      await expect(tabs.locator('[aria-current="page"]')).toHaveCount(1);
      await expect(section.screen).toBeVisible();
    }
  });

  test("navega pela barra de baixo e pela tela Mais no celular", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard");

    const bottomNav = page.getByRole("navigation", { name: "Painel" });

    // Os itens apontam para o evento selecionado: antes de ele chegar, Passageiros leva ao cadastro do circuito.
    await expect(page.getByRole("region", { name: "Resumo de Congresso Regional 2026" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");

    await bottomNav.getByRole("link", { name: "Passageiros" }).click();
    await expect(page).toHaveURL(new RegExp(`/events/${EVENT_OPEN_ID}`));
    await expect(bottomNav.getByRole("link", { name: "Passageiros" })).toHaveAttribute("aria-current", "page");

    await bottomNav.getByRole("link", { name: "Financeiro" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/financial`);
    await expect(bottomNav.getByRole("link", { name: "Financeiro" })).toHaveAttribute("aria-current", "page");

    await bottomNav.getByRole("link", { name: "Mais" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/more`);
    await expect(bottomNav.getByRole("link", { name: "Mais" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("region", { name: "Dados da conta" })).toContainText("Marcos Oliveira");

    await page.getByRole("link", { name: /^Congregações/ }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/congregations`);
    // Empilhada atras de Mais: o item continua ativo e a barra "‹ Mais" aparece no topo.
    await expect(bottomNav.getByRole("link", { name: "Mais" })).toHaveAttribute("aria-current", "page");

    await page.getByRole("link", { name: "Voltar para Mais" }).click();

    await expect(page).toHaveURL(`${E2E_BASE_URL}/more`);
    await expect(page.getByRole("region", { name: "Dados da conta" })).toBeVisible();

    await bottomNav.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    await expect(bottomNav.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
    await expect(overviewScreen(page)).toBeVisible();
  });
});

test.describe("papéis da congregação", () => {
  test("o coordenador vê o escopo e as abas da congregação, navega por elas e finaliza e reabre a lista", async ({
    page,
    request,
  }) => {
    await request.delete(`${E2E_API_BASE_URL}/__e2e-state/${EVENT_E2E_FINALIZE_ID}`);
    await openShell(page, CONGREGATION_COORDINATOR, "/dashboard", { eventId: EVENT_E2E_FINALIZE_ID });

    await expect(page.getByText("Jardim Paulista · Cód. 31245").filter({ visible: true })).toBeVisible();

    const tabs = page.getByRole("navigation", { name: "Seções do evento" });
    // O contador de Passageiros e o da propria congregacao (24), nao o do evento inteiro (42).
    await expect(tabs.getByRole("link")).toHaveText([/^Visão geral/, /^Passageiros\s*24$/, /^Pagamentos/, /^Equipe/]);

    // O seletor marca o evento da tela.
    await page
      .getByRole("banner")
      .getByRole("button", { expanded: false, name: /Congresso de Primavera/ })
      .click();
    await expect(
      page.getByRole("menuitemradio", { name: /Congresso de Primavera \(lista\)/, checked: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Finalizar lista" }).click();
    await expect(page.getByRole("button", { name: "Reabrir lista" })).toBeVisible();

    await page.getByRole("button", { name: "Reabrir lista" }).click();
    await expect(page.getByRole("button", { name: "Finalizar lista" })).toBeVisible();

    const payments = tabs.getByRole("link", { name: /^Pagamentos/ });
    await payments.click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/financial`);
    await expect(payments).toHaveAttribute("aria-current", "page");

    const team = tabs.getByRole("link", { name: /^Equipe/ });
    await team.click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/team`);
    await expect(team).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Equipe da congregação", exact: true })).toBeVisible();
  });

  test("o assistente não finaliza a lista, não tem Equipe e é levado ao painel nas rotas do circuito", async ({
    page,
  }) => {
    await openShell(page, CONGREGATION_ASSISTANT, "/dashboard");

    const tabs = page.getByRole("navigation", { name: "Seções do evento" });
    await expect(tabs.getByRole("link")).toHaveText([/^Visão geral/, /^Passageiros\s*24$/, /^Pagamentos/]);

    const finalize = page.getByRole("button", { name: "Finalizar lista" });
    await expect(finalize).toHaveAttribute("aria-disabled", "true");
    await expect(finalize).toHaveAccessibleDescription(/Apenas o coordenador do arranjo de ônibus na congregação/);

    // `force`: o botao e `aria-disabled`, e o Playwright o trata como desabilitado; o clique e o que se testa.
    await finalize.click({ force: true });
    await expect(
      page.getByRole("region", { name: "Notificações" }).getByText(/Apenas o coordenador do arranjo/),
    ).toBeVisible();

    for (const forbidden of ["/team", "/congregations", "/settings"]) {
      await page.goto(forbidden);
      await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    }
  });
});

test.describe("sair do sistema", () => {
  test("sai pelo menu do avatar no desktop e avisa a API", async ({ page, request }) => {
    const user = { ...CIRCUIT_COORDINATOR, accessToken: "e2e-logout-desktop" };

    await request.delete(`${E2E_API_BASE_URL}/__logouts/${user.accessToken}`);

    await openShell(page, user, "/dashboard");

    await page.getByRole("button", { name: "Conta de Marcos Oliveira" }).click();
    const account = page.getByRole("group", { name: "Conta" });
    await expect(account).toContainText("Coordenador do arranjo de ônibus no circuito");
    await account.getByRole("button", { name: "Sair" }).click();

    await expect(page).toHaveURL(`${E2E_BASE_URL}/login`);
    const logouts = await request.get(`${E2E_API_BASE_URL}/__logouts/${user.accessToken}`);
    await expect(logouts.json()).resolves.toEqual({ count: 1 });

    // A sessao acabou: o gate manda de volta ao login.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fdashboard$/);
  });

  test("sai pela tela Mais no celular e avisa a API", async ({ page, request }) => {
    const user = { ...CIRCUIT_COORDINATOR, accessToken: "e2e-logout-mobile" };

    await request.delete(`${E2E_API_BASE_URL}/__logouts/${user.accessToken}`);

    await page.setViewportSize(MOBILE);
    await openShell(page, user, "/more");

    await page.getByRole("button", { name: "Sair" }).click();

    await expect(page).toHaveURL(`${E2E_BASE_URL}/login`);
    const logouts = await request.get(`${E2E_API_BASE_URL}/__logouts/${user.accessToken}`);
    await expect(logouts.json()).resolves.toEqual({ count: 1 });
  });
});

test.describe("tema escuro", () => {
  /** O valor do token de texto, que muda de um tema para o outro, onde o elemento esta. */
  function readTextToken(element: Locator) {
    return element.evaluate((node) => getComputedStyle(node).getPropertyValue("--suoac-color-text-primary").trim());
  }

  test("a casca nova e os estados alternativos nascem no escuro, e a tela v1 fica contida no claro", async ({
    page,
  }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/passengers", { theme: "dark" });

    // Tela v1 (Passageiros): dentro da contenção, com o texto do tema claro.
    const legacyTitle = page.getByRole("heading", { level: 1, name: "Passageiros" });
    await expect(legacyTitle).toBeVisible();
    expect(await readTextToken(legacyTitle)).toBe("#1e1f24");

    // A Visão geral já nasceu nos dois temas.
    await page.goto("/dashboard");
    await expect(overviewScreen(page)).toBeVisible();
    expect(await readTextToken(overviewScreen(page))).toBe("#e9efed");

    // A casca nova usa o tema escolhido.
    expect(await readTextToken(page.getByRole("banner"))).toBe("#e9efed");

    // O estado alternativo do Início (rascunho) tambem e nativo, sem a contencao clara.
    await switchEvent(page, "Assembleia Especial 2027");
    const draft = page.getByRole("region", { name: "Evento em rascunho" });
    await expect(draft).toBeVisible();
    expect(await readTextToken(draft)).toBe("#e9efed");
  });

  test("a tela Mais nasce no escuro", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await openShell(page, CIRCUIT_COORDINATOR, "/more", { theme: "dark" });

    const account = page.getByRole("region", { name: "Dados da conta" });
    await expect(account).toBeVisible();
    expect(await readTextToken(account)).toBe("#e9efed");
    await expect(page.getByRole("switch", { name: "Tema escuro" })).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("flag desligada", () => {
  test("o shell legado continua no ar, sem nenhum elemento do shell novo", async ({ page }) => {
    await openShell(page, CIRCUIT_COORDINATOR, "/dashboard", { appShell: false });

    await expect(page.getByRole("heading", { name: /^Boa tarde, Marcos Oliveira!/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();

    await expect(page.getByRole("navigation", { name: "Seções do evento" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Painel" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Conta de Marcos Oliveira" })).toHaveCount(0);
  });
});
