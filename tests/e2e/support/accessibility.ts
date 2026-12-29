import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { waitForAnimations } from "./animations";

const BLOCKING_IMPACTS: readonly unknown[] = ["serious", "critical"];

/**
 * Varre a tela com o axe e recusa violação séria ou crítica. A falha lista a regra e os elementos,
 * em vez do resultado inteiro do axe, que passa de mil linhas.
 */
export async function expectNoBlockingViolations(page: Page): Promise<void> {
  // O botão que acabou de habilitar ainda está meio transparente, e o ônibus chega de fora da tela: sem
  // esperar, o axe mede a cor de passagem e não enxerga as poltronas.
  await waitForAnimations(page);

  const { violations, incomplete } = await new AxeBuilder({ page }).analyze();
  // Regra que quebra no meio não vira violação: sem isto, ela passaria sem ter medido nada.
  const broken = incomplete.filter((result) => "error" in result).map(({ id }) => id);
  expect(broken, "regras que o axe não conseguiu avaliar").toEqual([]);

  const blocking = violations
    .filter(({ impact }) => BLOCKING_IMPACTS.includes(impact))
    .map(({ id, impact, help, nodes }) => ({ id, impact, help, targets: nodes.map(({ target }) => target.join(" ")) }));

  expect(blocking).toEqual([]);
}
