import { expect, test, type Request } from "@playwright/test";

/**
 * A rota `/accept-invitation`, aberta pelo link do convite (SUC-175).
 *
 * Só cobre o que depende da resposta real do servidor. O fluxo de aceite e os
 * estados do convite estão nos testes unitários da página.
 */
test.describe("rota de aceite de convite", () => {
  test("não deixa o token sair no cabeçalho Referer", async ({ page }) => {
    const requests: Request[] = [];
    page.on("request", (request) => requests.push(request));

    const response = await page.goto("/accept-invitation?token=token-valido");
    const assets = requests.filter((request) => request.url().includes("/_next/static/"));
    const assetHeaders = await Promise.all(assets.map((request) => request.allHeaders()));

    /*
     * O token está na URL por contrato, como em `/reset-password`. Com a política
     * geral do app, todo chunk de `/_next/static` levaria a URL inteira no `Referer`.
     */
    expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
    expect(assetHeaders.length).toBeGreaterThan(0);
    expect(assetHeaders.filter((headers) => headers["referer"]?.includes("token-valido"))).toEqual([]);
  });
});
