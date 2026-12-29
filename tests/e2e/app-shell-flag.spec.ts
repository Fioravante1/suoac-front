import { expect, test, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { overrideFlags } from "./support/feature-flags";
import { CIRCUIT_COORDINATOR } from "./support/fixtures";
import { authenticateContext } from "./support/session";

/**
 * Troca de `REDESIGN_APP_SHELL` com a aba aberta (SUC-153). O Next reaproveita o layout na navegacao por
 * link e renderiza so a pagina: sem o `ShellRedesignSync`, cada um ficaria com um valor da flag.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

/** O titulo de cada tela. O da nova e so para leitor de tela, por isso o teste confere presenca, e nao visibilidade. */
const NEW_SCREEN = "Visão geral";
const CURRENT_SCREEN = "Boa tarde, Marcos Oliveira!";

/** O valor computado da superficie: na contencao clara ele e o do tema claro, mesmo com a pagina no escuro. */
function surfaceColor(page: Page, heading: string): Promise<string> {
  return page
    .getByRole("heading", { name: heading })
    .evaluate((element) => getComputedStyle(element).getPropertyValue("--suoac-color-surface").trim());
}

const CASES = [
  { name: "liga o shell novo", isEnabled: true, heading: NEW_SCREEN },
  { name: "desliga o shell novo", isEnabled: false, heading: CURRENT_SCREEN },
];

for (const { name, isEnabled, heading } of CASES) {
  test(`${name} com a aba aberta e o Início abre como depois de recarregar`, async ({ page }) => {
    await authenticateContext(page.context(), CIRCUIT_COORDINATOR, { theme: "dark", appShell: !isEnabled });
    await freezeClock(page);
    await page.goto("/passengers");
    await expect(page.getByRole("heading", { level: 1, name: "Passageiros" })).toBeVisible();

    await overrideFlags(page.context(), { REDESIGN_APP_SHELL: isEnabled });
    await page.evaluate(() => document.documentElement.setAttribute("data-e2e-same-document", ""));
    await page
      .getByRole("link", { name: /^(Dashboard|Visão geral)$/ })
      .filter({ visible: true })
      .first()
      .click();

    const newShellTabs = page.getByRole("navigation", { name: "Seções do evento" });
    await expect(page.getByRole("heading", { name: heading })).toBeAttached();
    await expect(newShellTabs).toHaveCount(isEnabled ? 1 : 0);
    // Foi navegação por link, e não carga nova, que esconderia o problema.
    await expect(page.locator("html[data-e2e-same-document]")).toHaveCount(1);
    const surfaceAfterClick = await surfaceColor(page, heading);

    await page.reload();
    await expect(page.getByRole("heading", { name: heading })).toBeAttached();
    await expect(newShellTabs).toHaveCount(isEnabled ? 1 : 0);
    expect(surfaceAfterClick).toBe(await surfaceColor(page, heading));
  });
}
