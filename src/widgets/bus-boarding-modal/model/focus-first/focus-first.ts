/**
 * Põe o foco no primeiro elemento que o aceitar. Quem abriu a ficha ou os pagamentos pode ter sumido
 * da tela ou ficado desativado enquanto eles estavam abertos, e o foco cairia no vazio.
 * O `body` não conta: é o que resta como origem no Safari, onde clicar num botão não lhe dá o foco.
 */
export function focusFirst(...candidates: ReadonlyArray<HTMLElement | null | undefined>): void {
  candidates.some((element) => {
    if (!element?.isConnected || element === document.body || element.matches(":disabled")) return false;

    element.focus({ preventScroll: true });

    return document.activeElement === element;
  });
}
