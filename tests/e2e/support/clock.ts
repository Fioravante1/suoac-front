import type { Page } from "@playwright/test";

import { E2E_NOW } from "./fixtures";

/**
 * Fixa o relogio do navegador em `E2E_NOW` (12:00 em Sao Paulo, 16 dias antes do evento
 * aberto): a contagem regressiva ("Faltam 16 dias"), as etapas e a saudacao ("Boa tarde")
 * dependem do "hoje", e sem isso o teste e a baseline envelheceriam um dia por dia.
 *
 * `setFixedTime`, e nao `pauseAt`: este so para o `Date` e deixa timers e animacoes correrem.
 * Pausar o relogio inteiro trava `setTimeout` e `requestAnimationFrame`, e a hidratacao, as
 * consultas e as transicoes passariam a estourar o tempo. Chamar antes do `goto`. A spec precisa
 * declarar `test.use({ timezoneId: "America/Sao_Paulo" })`, para a saudacao nao depender do
 * fuso da maquina.
 */
export async function freezeClock(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(E2E_NOW));
}
