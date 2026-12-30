import { expect, type Page } from "@playwright/test";

const MARK = "__e2eDocument";

/**
 * Marca o documento aberto. A marca vive no `window`, como o cache do React Query: sobrevive a
 * navegacao interna e some quando a pagina recarrega.
 */
export async function markDocument(page: Page): Promise<void> {
  await page.evaluate((mark) => Object.assign(window, { [mark]: true }), MARK);
}

/** Confirma que a pagina recarregou desde `markDocument`: nada do que estava em memoria ficou. */
export async function expectNewDocument(page: Page): Promise<void> {
  // `waitForFunction` atravessa a navegacao: `evaluate` falharia se ela acontecesse no meio.
  await page.waitForFunction((mark) => !(mark in window), MARK);
  await expect(page.locator("body")).toBeVisible();
}
