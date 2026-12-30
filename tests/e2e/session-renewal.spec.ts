import { randomUUID } from "node:crypto";

import { expect, test, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { expectNewDocument, markDocument } from "./support/document";
import { E2E_API_BASE_URL, E2E_BASE_URL } from "./support/environment";
import {
  CIRCUIT_COORDINATOR,
  CONGREGATION_COORDINATOR,
  EVENT_E2E_RENEWAL_ID,
  EVENT_OPEN_ID,
  type E2eUser,
} from "./support/fixtures";
import { authenticateContext } from "./support/session";

/**
 * A renovacao da sessao com varias abas e o prazo das chamadas a API (SUC-176).
 *
 * A API simulada recusa o refresh token ja usado, como a real, e segura as renovacoes ate as duas
 * chegarem: assim uma aba sempre perde, em vez de so as vezes.
 */
test.use({
  timezoneId: "America/Sao_Paulo",
  /*
   * A renovacao responde com um redirecionamento, e o `upgrade-insecure-requests` da CSP o mandaria para
   * `https`, que o servidor do teste nao tem. Em producao tudo ja e `https`.
   */
  bypassCSP: true,
});

const FINALIZE_LIST = "Finalizar lista";
const REOPEN_LIST = "Reabrir lista";

interface SessionOptions {
  renewal?: "immediate" | "paired" | "held";
  silent?: "reads" | "writes";
}

/** As requisicoes que o navegador refez e chegaram ao fim, por aba. */
function countReplays(tab: Page): () => number {
  const replays: number[] = [];

  tab.on("response", (response) => {
    if (response.url().includes("_renewal=") && response.ok()) replays.push(response.status());
  });

  return () => replays.length;
}

interface ControlledSession {
  id: string;
  accessToken: string;
  expiredAccessToken: string;
  refreshToken: string;
}

interface SessionReport {
  renewed: number;
  refused: number;
  writes: number;
  waiting: number;
}

async function openSession(
  request: APIRequestContext,
  userKey: "circuitCoordinator" | "congregationCoordinator",
  options: SessionOptions = {},
): Promise<ControlledSession> {
  const id = randomUUID();
  const response = await request.post(`${E2E_API_BASE_URL}/__sessions`, { data: { id, userKey, ...options } });

  return { id, ...((await response.json()) as Omit<ControlledSession, "id">) };
}

async function readReport(request: APIRequestContext, { id }: ControlledSession): Promise<SessionReport> {
  return (await request.get(`${E2E_API_BASE_URL}/__sessions/${id}`)).json() as Promise<SessionReport>;
}

async function closeSession(request: APIRequestContext, { id }: ControlledSession): Promise<void> {
  await request.delete(`${E2E_API_BASE_URL}/__sessions/${id}`);
}

function withTokens({ user }: E2eUser, session: ControlledSession, isExpired: boolean): E2eUser {
  return {
    user,
    accessToken: isExpired ? session.expiredAccessToken : session.accessToken,
    refreshToken: session.refreshToken,
  };
}

async function openTabs(context: BrowserContext): Promise<[Page, Page]> {
  const tabs: [Page, Page] = [await context.newPage(), await context.newPage()];

  await Promise.all(tabs.map((tab) => freezeClock(tab)));

  return tabs;
}

async function sessionCookies(context: BrowserContext): Promise<string[]> {
  const cookies = await context.cookies(E2E_BASE_URL);

  return cookies.map(({ name }) => name).filter((name) => /^suoac-(access-token|refresh-token|user)$/.test(name));
}

async function expectConnected(tab: Page): Promise<void> {
  await expect(tab.getByRole("region", { name: "Precisa da sua atenção" })).toBeVisible();
  await expect(tab).toHaveURL(`${E2E_BASE_URL}/dashboard`);
  await expect(tab.getByText("Sua sessão expirou")).toHaveCount(0);
}

test.describe("duas abas com o token vencido", () => {
  test("renovam juntas e continuam conectadas", async ({ context, request }) => {
    const session = await openSession(request, "circuitCoordinator", { renewal: "paired" });
    await authenticateContext(context, withTokens(CIRCUIT_COORDINATOR, session, true), { eventId: EVENT_OPEN_ID });
    const tabs = await openTabs(context);
    const replays = tabs.map(countReplays);

    await Promise.all(tabs.map((tab) => tab.goto("/dashboard")));

    await Promise.all(tabs.map(expectConnected));
    // Foi a requisicao refeita que trouxe os dados, e nao a nova tentativa da consulta.
    expect(replays.map((count) => count())).toEqual([1, 1]);
    expect(await sessionCookies(context)).toHaveLength(3);
    // A API recusou mesmo uma delas: sem isso, o teste passaria sem testar nada.
    expect(await readReport(request, session)).toMatchObject({ renewed: 1, refused: 1 });

    // E a sessao serve para o que vem depois, nas duas.
    await Promise.all(tabs.map((tab) => tab.reload()));
    await Promise.all(tabs.map(expectConnected));
  });

  test("cada alteração chega à API uma vez só", async ({ context, request }) => {
    await request.delete(`${E2E_API_BASE_URL}/__e2e-state/${EVENT_E2E_RENEWAL_ID}`);
    const session = await openSession(request, "congregationCoordinator", { renewal: "paired" });
    const options = { eventId: EVENT_E2E_RENEWAL_ID };
    await authenticateContext(context, withTokens(CONGREGATION_COORDINATOR, session, false), options);
    const tabs = await openTabs(context);
    await Promise.all(tabs.map((tab) => tab.goto("/dashboard")));
    await Promise.all(tabs.map((tab) => expect(tab.getByRole("button", { name: FINALIZE_LIST })).toBeEnabled()));
    await Promise.all(tabs.map((tab) => tab.waitForLoadState("networkidle")));

    await authenticateContext(context, withTokens(CONGREGATION_COORDINATOR, session, true), options);
    await Promise.all(tabs.map((tab) => tab.getByRole("button", { name: FINALIZE_LIST }).click()));

    await Promise.all(tabs.map((tab) => expect(tab.getByRole("button", { name: REOPEN_LIST })).toBeVisible()));
    await Promise.all(tabs.map((tab) => expect(tab).toHaveURL(`${E2E_BASE_URL}/dashboard`)));
    expect(await readReport(request, session)).toMatchObject({ renewed: 1, refused: 1, writes: 2 });
  });

  test("a requisição refeita não traz os dados da conta que entrou na outra aba", async ({ context, request }) => {
    const session = await openSession(request, "circuitCoordinator", { renewal: "held" });
    await authenticateContext(context, withTokens(CIRCUIT_COORDINATOR, session, true), { eventId: EVENT_OPEN_ID });
    const page = await context.newPage();
    await freezeClock(page);
    await page.goto("/dashboard");
    await markDocument(page);
    await expect.poll(async () => (await readReport(request, session)).waiting).toBe(1);

    await authenticateContext(context, CONGREGATION_COORDINATOR, { eventId: EVENT_OPEN_ID });
    await closeSession(request, session);

    // A pagina recarrega ja como a outra conta, em vez de misturar as duas no mesmo documento.
    await expectNewDocument(page);
    await expect(page).toHaveURL(`${E2E_BASE_URL}/dashboard`);
    await expect(page.getByText("Jardim Paulista · Cód. 31245").filter({ visible: true })).toBeVisible();
    await expect(page.getByText(CIRCUIT_COORDINATOR.user.name)).toHaveCount(0);
    expect(await sessionCookies(context)).toHaveLength(3);
  });
});

test.describe("sessão encerrada", () => {
  for (const isExpired of [true, false]) {
    test(`leva à entrada, com o token de acesso ${isExpired ? "vencido" : "revogado"}`, async ({
      context,
      request,
    }) => {
      const session = await openSession(request, "circuitCoordinator");
      await authenticateContext(context, withTokens(CIRCUIT_COORDINATOR, session, isExpired));
      await closeSession(request, session);
      const page = await context.newPage();

      await page.goto("/events");

      await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
      await expect(page).toHaveURL(/\/login\?sessionExpired=true&returnUrl=%2Fevents$/);
      expect(await sessionCookies(context)).toEqual([]);

      // Parou de tentar: cada consulta que a tela ja tinha na fila e recusada uma vez, e o numero nao cresce mais.
      const { refused } = await readReport(request, session);
      expect(refused).toBeLessThanOrEqual(10);
      await page.waitForTimeout(2_000);
      expect((await readReport(request, session)).refused).toBe(refused);
    });
  }
});

test.describe("API sem resposta", () => {
  test.setTimeout(60_000);

  test("a consulta mostra o erro dentro do prazo, sem encerrar a sessão", async ({ context, request }) => {
    const session = await openSession(request, "circuitCoordinator", { silent: "reads" });
    await authenticateContext(context, withTokens(CIRCUIT_COORDINATOR, session, false), { appShell: false });
    const page = await context.newPage();

    await page.goto("/events");

    // 15 s de prazo, com folga para a pagina abrir, e longe dos 30 s de uma segunda tentativa.
    await expect(page.getByText("O servidor demorou para responder")).toBeVisible({ timeout: 22_000 });
    expect(await sessionCookies(context)).toHaveLength(3);
  });

  test("a alteração não é repetida, e a mensagem manda conferir antes", async ({ context, request }) => {
    const session = await openSession(request, "congregationCoordinator", { silent: "writes" });
    await authenticateContext(context, withTokens(CONGREGATION_COORDINATOR, session, false), {
      eventId: EVENT_E2E_RENEWAL_ID,
    });
    const page = await context.newPage();
    await freezeClock(page);
    await page.goto("/dashboard");

    await page.getByRole("button", { name: /^(Finalizar|Reabrir) lista$/ }).click();

    await expect(page.getByText(/não sabemos se a alteração foi salva\. Confira antes/)).toBeVisible({
      timeout: 22_000,
    });
    expect(await readReport(request, session)).toMatchObject({ writes: 1 });
  });
});
