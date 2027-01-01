import type { Page } from "@playwright/test";

/**
 * Pecas comuns das specs de regressao visual (SUC-42): os temas, as larguras do
 * responsivo e os dois preparos que tornam a captura deterministica.
 *
 * As larguras sao as de uso real, uma por faixa: celular (abaixo de 760px),
 * tablet retrato (760px a 1023px) e desktop (1024px em diante).
 */
export const THEMES = ["light", "dark"] as const;

export const VIEWPORTS = [
  { name: "celular", width: 390, height: 844 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1280, height: 900 },
] as const;

/**
 * Forca o carregamento das imagens `loading="lazy"` e espera decodifica-las.
 *
 * Numa captura de pagina inteira o Playwright redimensiona a janela, o que
 * dispara o carregamento tardio no meio da captura: duas capturas seguidas
 * diferem em alguns pixels e `toHaveScreenshot` nunca estabiliza (a marca do
 * painel, no celular).
 */
export async function settleImages(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const images = [...document.images];

    images.forEach((image) => {
      image.loading = "eager";
    });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  });
}

/**
 * Estica a janela ate a altura do conteudo, em vez de usar `fullPage`.
 *
 * A captura de pagina inteira do Playwright redimensiona a janela no meio da
 * captura, e no celular, em que o conteudo passa da altura da tela, duas capturas
 * seguidas diferiam em dezenas de pixels (bordas dos campos) e a baseline nunca
 * estabilizava. Com a janela ja na altura final nada se mexe durante a captura.
 */
export async function fitViewportToContent(page: Page, width: number): Promise<void> {
  const measureHeight = () => page.evaluate(() => document.documentElement.scrollHeight);

  await page.setViewportSize({ width, height: await measureHeight() });
  // Segunda medida: com `100dvh` e centralizacao o conteudo se reflui ao crescer a
  // janela, e a primeira altura pode nao ser a final.
  await page.setViewportSize({ width, height: await measureHeight() });
}

/**
 * Troca o ano do rodape ("© 2027 SUOAC") pelo da baseline. Ele vem do relogio do servidor, que `freezeClock`
 * nao alcanca: sem isso, a captura deixaria de bater a cada 1o de janeiro. Chamar logo antes da captura, com
 * a pagina ja hidratada.
 */
export async function pinFooterYear(page: Page): Promise<void> {
  const copyright = page.getByText(/^© \d{4} SUOAC$/);

  await copyright.evaluate((element) => {
    element.textContent = "© 2026 SUOAC";
  });
}

/**
 * Deixa o navegador pintar dois quadros depois de a janela mudar de tamanho. A barra de baixo do
 * tablet e uma pilula com sombra e desfoque, e rasterizada no meio da mudanca ela diferia da
 * baseline em tons dos cantos (1 nivel em dezenas de pixels), de vez em quando.
 */
export function waitForFrames(page: Page): Promise<void> {
  return page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}
