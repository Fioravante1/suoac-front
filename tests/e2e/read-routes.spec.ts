import { expect, test } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { CIRCUIT_COORDINATOR, EVENT_OPEN_ID, EVENT_OVERVIEW_ID, OVERVIEW_COORDINATOR } from "./support/fixtures";
import { authenticateContext } from "./support/session";

/** As leituras das telas novas por Route Handler, fora da fila de Server Actions (SUC-180). */
test.use({ timezoneId: "America/Sao_Paulo" });

const READ_PATHS = [
  "/api/users/me",
  "/api/circuits/me",
  "/api/events/selected",
  `/api/events/${EVENT_OPEN_ID}`,
  `/api/events/${EVENT_OPEN_ID}/passengers?page=1`,
];

for (const path of READ_PATHS) {
  test(`${path} responde 401 sem sessão, em JSON e sem cache`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });

    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(await response.json()).toMatchObject({ statusCode: 401 });
  });
}

test("a rota mantém o status da API e recusa identificador que não é um id", async ({ context }) => {
  await authenticateContext(context, CIRCUIT_COORDINATOR);

  const missing = await context.request.get("/api/events/40000000-0000-4000-8000-0000000000ff");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["cache-control"]).toBe("no-store");
  expect(await missing.json()).toEqual({ statusCode: 404, message: "Evento não encontrado." });

  for (const id of ["..%2Fusers%2Fme", "abc", "%2e%2e"]) {
    const refused = await context.request.get(`/api/events/${id}/overview`);
    expect([400, 404]).toContain(refused.status());
  }
});

test("a Visão geral lê tudo ao mesmo tempo, sem Server Action", async ({ page, context }) => {
  await authenticateContext(context, OVERVIEW_COORDINATOR, { eventId: EVENT_OVERVIEW_ID });
  await freezeClock(page);
  const actions: string[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  page.on("request", (request) => {
    if (request.headers()["next-action"]) actions.push(request.url());
    if (!request.url().includes("/api/")) return;
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
  });
  page.on("requestfinished", (request) => {
    if (request.url().includes("/api/")) inFlight -= 1;
  });

  await page.goto("/dashboard");

  await expect(page.getByRole("list", { name: "Ônibus do dia" })).toBeVisible();
  await expect(page.getByText("Cidade Alta com 21% pago")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(actions).toEqual([]);
  expect(maxInFlight).toBeGreaterThanOrEqual(3);
});

test("o service worker não guarda as leituras", async ({ page, context }) => {
  await authenticateContext(context, OVERVIEW_COORDINATOR, { eventId: EVENT_OVERVIEW_ID });
  await freezeClock(page);
  await page.goto("/dashboard");
  await page.evaluate(async () => navigator.serviceWorker.ready);
  // Na segunda carga a pagina ja nasce controlada pelo service worker.
  await page.reload();
  await expect(page.getByRole("list", { name: "Ônibus do dia" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const cachedPaths = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));

    return keys.flat().map(({ url }) => new URL(url).pathname);
  });

  expect(cachedPaths).toContain("/offline.html");
  expect(cachedPaths.filter((path) => path.startsWith("/api/"))).toEqual([]);
});
