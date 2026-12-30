import { expect, test, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { expectNewDocument, markDocument } from "./support/document";
import { E2E_BASE_URL } from "./support/environment";
import { overrideFlags } from "./support/feature-flags";
import {
  CIRCUIT_COORDINATOR,
  EVENT_OPEN_ID,
  FIRST_ACCESS_USER,
  OTHER_CONGREGATION_COORDINATOR,
  type E2eUser,
} from "./support/fixtures";

/**
 * A navegacao que abre e encerra a sessao (SUC-173): o que uma conta carregou nao passa para a
 * seguinte, e a entrada so leva a caminhos do proprio site.
 *
 * Aqui a sessao nasce na tela de entrada, e nao em `authenticateContext`: a passagem de uma conta
 * para outra na mesma aba e o que se testa.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

const LOGIN_PASSWORD = "qualquer-senha";

/** O primeiro inscrito que cada conta ve no evento. As duas primeiras paginas nao tem ninguem em comum. */
const CIRCUIT_PASSENGER = "Adriana Almeida";
const CONGREGATION_PASSENGER = "Beatriz Barbosa";

/** Os RGs dos inscritos na tela. */
function passengerDocuments(page: Page) {
  return page.getByText(/^\d{2}\.\d{3}\.\d{3}-\d$/);
}

async function submitLogin(page: Page, { user }: E2eUser): Promise<void> {
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByRole("textbox", { name: "Senha" }).fill(LOGIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

/** Abre o evento pelos links da tela: `goto` recarregaria a pagina e esconderia o que se testa. */
async function openEventByLinks(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Eventos" }).first().click();
  await page.locator(`a[href="/events/${EVENT_OPEN_ID}"]`).first().click();
  await expect(page).toHaveURL(`${E2E_BASE_URL}/events/${EVENT_OPEN_ID}`);
  await expect(page.getByRole("heading", { level: 1, name: "Congresso Regional 2026" })).toBeVisible();
}

test.describe("troca de conta na mesma aba", () => {
  test("a conta seguinte abre o mesmo evento e só vê os próprios dados", async ({ page }) => {
    await overrideFlags(page.context(), { REDESIGN_APP_SHELL: false });
    await freezeClock(page);
    await page.goto("/login");

    await submitLogin(page, CIRCUIT_COORDINATOR);
    await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    await openEventByLinks(page);
    await expect(page.getByText(CIRCUIT_PASSENGER).filter({ visible: true }).first()).toBeVisible();
    const circuitDocuments = await passengerDocuments(page).allTextContents();
    expect(circuitDocuments.length).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/login`);

    await submitLogin(page, OTHER_CONGREGATION_COORDINATOR);
    await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    await openEventByLinks(page);

    await expect(page.getByText(CONGREGATION_PASSENGER).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText(CIRCUIT_PASSENGER)).toHaveCount(0);
    const congregationDocuments = await passengerDocuments(page).allTextContents();
    expect(congregationDocuments.length).toBeGreaterThan(0);
    expect(congregationDocuments.filter((document) => circuitDocuments.includes(document))).toEqual([]);
    await expect(page.getByText(CIRCUIT_COORDINATOR.user.name)).toHaveCount(0);
  });

  test("o botão Voltar não devolve a tela da conta que saiu", async ({ page }) => {
    await overrideFlags(page.context(), { REDESIGN_APP_SHELL: false });
    await freezeClock(page);
    await page.goto("/login");
    await submitLogin(page, CIRCUIT_COORDINATOR);
    await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    await openEventByLinks(page);
    await expect(page.getByText(CIRCUIT_PASSENGER).filter({ visible: true }).first()).toBeVisible();
    await markDocument(page);

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(`${E2E_BASE_URL}/login`);
    await expectNewDocument(page);
    await page.goBack();

    await expect(page).toHaveURL(/\/login\?returnUrl=/);
    await expect(page.getByText(CIRCUIT_PASSENGER)).toHaveCount(0);
  });

  for (const appShell of [false, true]) {
    test(`entrar e sair abrem um documento novo, com o shell ${appShell ? "novo" : "antigo"}`, async ({ page }) => {
      await overrideFlags(page.context(), { REDESIGN_APP_SHELL: appShell });
      await freezeClock(page);
      await page.goto("/login");
      await markDocument(page);

      await submitLogin(page, CIRCUIT_COORDINATOR);
      await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
      await expectNewDocument(page);
      await markDocument(page);

      if (appShell) await page.getByRole("button", { name: "Conta de Marcos Oliveira" }).click();
      await page.getByRole("button", { name: "Sair" }).click();

      await expect(page).toHaveURL(`${E2E_BASE_URL}/login`);
      await expectNewDocument(page);
      await expect(page.getByText("Sua sessão expirou")).toHaveCount(0);
    });
  }
});

test.describe("destino depois da entrada", () => {
  const EXTERNAL_ADDRESSES = [
    "https://site.example/a",
    "//site.example/a",
    "/\\site.example/a",
    "/\t/site.example/a",
    "/.//site.example/a",
    "/%2Fsite.example/a",
    "//suoac.com@site.example/a",
    "javascript:alert(1)",
  ];

  for (const address of EXTERNAL_ADDRESSES) {
    test(`leva ao painel quando o destino é ${JSON.stringify(address)}`, async ({ page }) => {
      await overrideFlags(page.context(), { REDESIGN_APP_SHELL: false });
      await page.goto(`/login?${new URLSearchParams({ returnUrl: address })}`);

      await submitLogin(page, CIRCUIT_COORDINATOR);

      await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    });
  }

  test("volta ao caminho interno com a query e a âncora", async ({ page }) => {
    const path = `/events/${EVENT_OPEN_ID}?origem=painel#inscricoes`;

    await overrideFlags(page.context(), { REDESIGN_APP_SHELL: false });
    await page.goto(`/login?${new URLSearchParams({ returnUrl: path })}`);

    await submitLogin(page, CIRCUIT_COORDINATOR);

    await expect(page).toHaveURL(`${E2E_BASE_URL}${path}`);
    await expect(page.getByRole("heading", { level: 1, name: "Congresso Regional 2026" })).toBeVisible();
  });

  test("no primeiro acesso, a troca de senha vem antes do destino", async ({ page }) => {
    await page.goto(`/login?${new URLSearchParams({ returnUrl: "/events" })}`);
    await markDocument(page);

    await submitLogin(page, FIRST_ACCESS_USER);

    await expect(page).toHaveURL(`${E2E_BASE_URL}/change-password`);
    await expect(page.getByRole("heading", { name: "Defina sua senha" })).toBeVisible();
    await expectNewDocument(page);
  });
});
