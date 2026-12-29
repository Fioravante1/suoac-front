import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

/** A rota que a navegação do shell pediu e que ainda não entrou na tela. */
let requestedPath: string | null = null;

function scrollToTop() {
  window.scrollTo(0, 0);
}

/**
 * Para o `onNavigate` dos links de navegação do shell: a tela pedida abre no topo, com o shell à
 * vista. O Next mantém a rolagem da tela anterior quando a nova já aparece na janela.
 *
 * A rolagem espera a tela nova (`useOpenAtPageTop`): no clique, o navegador guardaria o topo como a
 * posição da tela anterior, e o "voltar" perderia o ponto em que a pessoa estava. Na aba já aberta
 * não há tela a esperar.
 */
export function requestPageTop(href: string) {
  if (href === window.location.pathname) {
    scrollToTop();
    return;
  }

  requestedPath = href;
}

/** Leva ao topo a tela pedida pela navegação do shell. Voltar e avançar seguem com o navegador. */
export function useOpenAtPageTop() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    if (requestedPath === pathname) scrollToTop();
    requestedPath = null;
  }, [pathname]);
}
