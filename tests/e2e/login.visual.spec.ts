import { expect, test } from "@playwright/test";

import { E2E_BASE_URL } from "./support/environment";
import { THEMES, VIEWPORTS, fitViewportToContent, pinFooterYear, settleImages } from "./support/visual";

/**
 * Regressao visual da tela de entrada (SUC-42), nos dois temas e nas tres
 * larguras do responsivo (SUC-83).
 *
 * Roda so pelo contêiner (`yarn test:visual`): ver `scripts/test-visual.sh` e a
 * secao de regressao visual do README. Funcional e visual sao projetos separados
 * de proposito — o que o E2E funcional ja cobre nao se repete aqui, e o que muda
 * so de aparencia so aparece aqui.
 *
 * As larguras sao as de uso real, uma por faixa: celular (abaixo de 760px),
 * tablet retrato (760px a 1023px) e desktop (1024px em diante).
 */
for (const theme of THEMES) {
  for (const viewport of VIEWPORTS) {
    test(`tela de entrada, tema ${theme}, ${viewport.name}`, async ({ page, context }) => {
      await context.addCookies([{ name: "suoac-theme", value: theme, url: E2E_BASE_URL }]);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
      // Fonte carregada antes da captura: texto trocado de fonte e a diferenca
      // mais comum entre duas execucoes.
      await page.evaluate(() => document.fonts.ready);
      await settleImages(page);
      await fitViewportToContent(page, viewport.width);
      await pinFooterYear(page);

      await expect(page).toHaveScreenshot(`login-${theme}-${viewport.name}.png`);
    });
  }
}
