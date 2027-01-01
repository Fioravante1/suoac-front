import { randomUUID } from "node:crypto";

import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { expectNewDocument, markDocument } from "./support/document";
import { E2E_API_BASE_URL, E2E_BASE_URL } from "./support/environment";
import {
  CIRCUIT_COORDINATOR,
  CONGREGATION_COORDINATOR,
  EVENT_E2E_RENEWAL_ID,
  EVENT_OPEN_ID,
  OTHER_CONGREGATION_COORDINATOR,
  type E2eUser,
} from "./support/fixtures";
import { authenticateContext } from "./support/session";

/**
 * A conta que muda em uma aba enquanto outra esta parada (SUC-176). As abas dividem os cookies: sem o
 * aviso, a parada continuaria mostrando uma conta e enviando em nome da outra.
 *
 * O Service Worker fica fora para `page.route` alcancar a recarga.
 */
test.use({ timezoneId: "America/Sao_Paulo", serviceWorkers: "block" });

const LIST_BUTTON = /^(Finalizar|Reabrir) lista$/;

function accountMenu(page: Page, { user }: E2eUser) {
  return page.getByRole("button", { name: `Conta de ${user.name}` });
}

/**
 * Abre a Visao geral e espera a aba ficar parada de verdade: leitura pendente sairia sem cookies quando
 * `signIn` os tira, e levaria a entrada. Antes de a pagina hidratar a rede tambem fica quieta, por isso a
 * espera comeca pela ultima leva de leituras, a que depende do evento.
 */
async function gotoSettledDashboard(page: Page): Promise<void> {
  const lastReads = page.waitForResponse((response) => /\/api\/events\/[\w-]+\/passengers/.test(response.url()));

  await page.goto("/dashboard");
  await lastReads;
  await page.waitForLoadState("networkidle");
}

async function openDashboard(context: BrowserContext, user: E2eUser): Promise<Page> {
  const page = await context.newPage();
  await freezeClock(page);
  await gotoSettledDashboard(page);
  await expect(accountMenu(page, user)).toBeVisible();

  return page;
}

/** Entra pelo formulario, com a sessao anterior ja fora do navegador. */
async function signIn(page: Page, { user }: E2eUser): Promise<void> {
  await page.context().clearCookies({ name: /^suoac-(access-token|refresh-token|user|account)$/ });
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByRole("textbox", { name: "Senha" }).fill("qualquer-senha");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
}

/** Confirma que a aba continua no documento marcado, passado o tempo de um aviso chegar. */
async function expectSameDocument(page: Page): Promise<void> {
  const loads: string[] = [];
  page.on("load", () => loads.push(page.url()));
  await page.waitForTimeout(1_500);
  expect(loads).toEqual([]);
}

test("a aba parada recarrega como a conta que entrou na outra, uma vez só", async ({ context }) => {
  await authenticateContext(context, CIRCUIT_COORDINATOR, { eventId: EVENT_OPEN_ID });
  const idle = await openDashboard(context, CIRCUIT_COORDINATOR);
  const other = await context.newPage();
  await markDocument(idle);

  await signIn(other, OTHER_CONGREGATION_COORDINATOR);

  await expectNewDocument(idle);
  await expect(accountMenu(idle, OTHER_CONGREGATION_COORDINATOR)).toBeVisible();
  await expect(accountMenu(idle, CIRCUIT_COORDINATOR)).toHaveCount(0);
  await expect(idle).toHaveURL(`${E2E_BASE_URL}/dashboard`);
  await Promise.all([expectSameDocument(idle), expectSameDocument(other)]);
});

test("nenhuma alteração sai em nome da conta nova enquanto a aba recarrega", async ({ context, request }) => {
  const id = randomUUID();
  const opened = await request.post(`${E2E_API_BASE_URL}/__sessions`, {
    data: { id, userKey: "otherCongregationCoordinator" },
  });
  const tokens = (await opened.json()) as Pick<E2eUser, "accessToken" | "refreshToken">;
  await authenticateContext(context, CONGREGATION_COORDINATOR, { eventId: EVENT_E2E_RENEWAL_ID });
  const idle = await openDashboard(context, CONGREGATION_COORDINATOR);
  const listButton = idle.getByRole("button", { name: LIST_BUTTON });
  await expect(listButton).toBeEnabled();
  await listButton.focus();
  const position = await listButton.boundingBox();
  if (!position) throw new Error("O botão da lista não está na tela");

  // Segura a recarga: e nesse intervalo que um clique sairia com os cookies da outra conta.
  let releaseReload = () => {};
  const reloadReleased = new Promise<void>((resolve) => (releaseReload = resolve));
  let isReloading = false;
  await idle.route("**/dashboard", async (route) => {
    if (route.request().isNavigationRequest()) {
      isReloading = true;
      await reloadReleased;
    }
    await route.continue();
  });

  await authenticateContext(context, { ...OTHER_CONGREGATION_COORDINATOR, ...tokens });
  await openDashboard(context, OTHER_CONGREGATION_COORDINATOR);
  // So teclado e mouse daqui ate a recarga: os localizadores do Playwright esperam a navegacao terminar.
  await expect.poll(() => isReloading).toBe(true);
  await idle.keyboard.press("Enter");
  await idle.mouse.click(position.x + position.width / 2, position.y + position.height / 2);
  await idle.waitForTimeout(1_000);
  releaseReload();

  await expect(accountMenu(idle, OTHER_CONGREGATION_COORDINATOR)).toBeVisible();
  const report = await (await request.get(`${E2E_API_BASE_URL}/__sessions/${id}`)).json();
  expect(report).toMatchObject({ writes: 0 });
});

test("a mesma conta entrando de novo não recarrega a outra aba", async ({ context }) => {
  await authenticateContext(context, CIRCUIT_COORDINATOR, { eventId: EVENT_OPEN_ID });
  const idle = await openDashboard(context, CIRCUIT_COORDINATOR);
  const other = await context.newPage();
  const loads: string[] = [];
  idle.on("load", () => loads.push(idle.url()));

  await signIn(other, CIRCUIT_COORDINATOR);
  await expect(accountMenu(other, CIRCUIT_COORDINATOR)).toBeVisible();

  await expectSameDocument(idle);
  expect(loads).toEqual([]);
});

test("sair em uma aba leva a outra à entrada, sem falar em sessão expirada", async ({ context }) => {
  await authenticateContext(context, CIRCUIT_COORDINATOR, { eventId: EVENT_OPEN_ID });
  const idle = await openDashboard(context, CIRCUIT_COORDINATOR);
  const other = await openDashboard(context, CIRCUIT_COORDINATOR);

  await accountMenu(other, CIRCUIT_COORDINATOR).click();
  await other.getByRole("button", { name: "Sair" }).click();

  await expect(idle).toHaveURL(`${E2E_BASE_URL}/login`);
  await expect(idle.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await expect(idle.getByText(/sessão expirou/)).toHaveCount(0);
});

test("a aba que não recebeu o aviso descobre a troca ao voltar a ficar visível", async ({ context }) => {
  await authenticateContext(context, CIRCUIT_COORDINATOR, { eventId: EVENT_OPEN_ID });
  const idle = await context.newPage();
  // Sem o canal, a aba fica como a congelada em segundo plano: o aviso nao chega.
  await idle.addInitScript(() => Reflect.deleteProperty(window, "BroadcastChannel"));
  await freezeClock(idle);
  await gotoSettledDashboard(idle);
  await expect(accountMenu(idle, CIRCUIT_COORDINATOR)).toBeVisible();

  await signIn(await context.newPage(), OTHER_CONGREGATION_COORDINATOR);
  await expectSameDocument(idle);
  await expect(accountMenu(idle, CIRCUIT_COORDINATOR)).toBeVisible();
  await idle.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

  await expect(accountMenu(idle, OTHER_CONGREGATION_COORDINATOR)).toBeVisible();
  await expect(accountMenu(idle, CIRCUIT_COORDINATOR)).toHaveCount(0);
});
