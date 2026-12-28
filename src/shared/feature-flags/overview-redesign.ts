import "server-only";

import { redesignAppShellFlag, redesignOverviewFlag } from "./feature-flags";

/**
 * A Visão geral nova só aparece com o shell novo e a flag dela ligados.
 *
 * O layout privado (que tira a rota da contenção clara) e a página (que escolhe a tela) consultam
 * esta mesma função, e numa mesma requisição concordam. Entre requisições, se a flag muda com a aba
 * aberta, quem os acerta é o `OverviewRedesignSync`. Não precisa de `try/catch`: numa falha de avaliação, o
 * Flags SDK já devolve o `defaultValue` (`false`), e um `catch` aqui engoliria os erros de controle do Next.
 */
export async function isOverviewRedesignEnabled(): Promise<boolean> {
  const [isShellEnabled, isOverviewEnabled] = await Promise.all([redesignAppShellFlag(), redesignOverviewFlag()]);

  return isShellEnabled && isOverviewEnabled;
}
