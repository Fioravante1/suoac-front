import type { Page } from "@playwright/test";

/** Espera as animações e transições em curso. As sem fim ficam de fora, porque nunca terminam. */
export function waitForAnimations(page: Page): Promise<void> {
  return page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity);

    await Promise.allSettled(finite.map(({ finished }) => finished));
  });
}

/**
 * Espera as animações e retira as que já terminaram. Com `fill-mode: both` a animação de entrada segue
 * ativa depois do fim e mantém o cartão em camada própria, em que a posição fracionada arredonda ora
 * para um pixel, ora para o vizinho. Todas terminam no estado natural, então retirá-las não muda a tela.
 */
export async function clearAnimations(page: Page): Promise<void> {
  await waitForAnimations(page);
  await page.evaluate(() => {
    document
      .getAnimations()
      .filter(({ playState }) => playState === "finished")
      .forEach((animation) => animation.cancel());
  });
}
