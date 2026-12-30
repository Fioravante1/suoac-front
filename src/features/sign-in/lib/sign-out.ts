import { routes } from "@/shared/config";
import { hardNavigate, isRedirectRejection } from "@/shared/lib/navigation";

import { signOutAction } from "../api/sign-out-action";

/**
 * Encerra a sessao e abre a tela de entrada **recarregando a pagina**, para nada do que a conta carregou
 * (cache do React Query, cache do roteador, estado das telas) ficar para quem entrar depois.
 *
 * A action continua terminando em `redirect`: sem ele, o Next re-renderizaria a tela privada ja sem
 * sessao junto da resposta, e o `SessionGuard` anunciaria "sessao expirada" a quem escolheu sair. O
 * `redirect` chega aqui como rejeicao, e e a recarga que conclui a saida.
 *
 * Em caso de sucesso, a promessa nao termina: o documento atual esta de saida, e o "Saindo..." de quem
 * chamou precisa ficar na tela ate o proximo abrir. So a falha volta, como rejeicao.
 */
export async function signOut(): Promise<void> {
  try {
    await signOutAction();
  } catch (error) {
    if (!isRedirectRejection(error)) throw error;
  }

  hardNavigate(routes.login);

  await new Promise<never>(() => {});
}
