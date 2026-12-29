import { expect, test } from "@playwright/test";

import { clearAnimations } from "./support/animations";
import { OVERVIEW_SCENARIOS, openOverviewScenario } from "./support/overview-scenarios";
import { THEMES, VIEWPORTS, fitViewportToContent, settleImages, waitForFrames } from "./support/visual";

/**
 * Regressão visual da Visão geral nova (SUC-154), nos dois temas e nas três larguras: a do circuito,
 * a ocupação sem ônibus, os modais de embarque e de Adicionar ônibus e a da congregação.
 *
 * Roda só pelo contêiner (`yarn test:visual`), como as demais baselines. A página é capturada
 * inteira; o modal, na janela do dispositivo, que é o tamanho a que ele se ajusta.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

for (const scenario of OVERVIEW_SCENARIOS) {
  for (const theme of THEMES) {
    for (const viewport of VIEWPORTS) {
      test(`Visão geral nova, ${scenario.name}, tema ${theme}, ${viewport.name}`, async ({ page }) => {
        const { isDesktop } = await openOverviewScenario(page, scenario, theme, viewport);
        await settleImages(page);

        if (scenario.openModal) await scenario.openModal(page, isDesktop);
        else await fitViewportToContent(page, viewport.width);

        // O cursor fica onde clicou, e destacaria o que o modal pôs embaixo dele.
        await page.mouse.move(0, 0);
        await clearAnimations(page);
        await waitForFrames(page);

        await expect(page).toHaveScreenshot(`overview-${scenario.name}-${theme}-${viewport.name}.png`);
      });
    }
  }
}
