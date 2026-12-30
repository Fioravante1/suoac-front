import { NextResponse, type NextRequest } from "next/server";

import { withRenewalOutcome } from "@/shared/auth/renewal-outcome";
import { routeGuard } from "@/shared/auth/route-guard";
import { renewSession } from "@/shared/auth/session-renewal";
import { buildContentSecurityPolicy, generateNonce } from "@/shared/security";

const CSP_HEADER = "Content-Security-Policy";

/**
 * Next.js 16 Proxy (antigo Middleware). Compõe três concerns testáveis:
 *
 * 1. `renewSession` — renova o token vencido antes de uma Server Action ou exportação rodar, e faz o
 *    navegador refazer a requisição com os cookies novos;
 * 2. `routeGuard` — gate de autenticação (lê o cookie de sessão assinado);
 * 3. CSP por nonce — gerada por requisição e aplicada às respostas que renderizam
 *    página (o Next lê o header CSP da requisição e aplica o nonce nos próprios
 *    scripts no SSR). Headers de segurança estáticos ficam no `next.config.ts`.
 *
 * O `matcher` precisa ser literal estático para ser analisado em build-time.
 * Exclui assets do Next e arquivos com extensão. As rotas de API entram só pela renovação: fazem a
 * própria checagem de sessão e respondem JSON, não devendo ser redirecionadas para a entrada.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const renewal = await renewSession(request);

  if (renewal.action === "respond") {
    return renewal.response;
  }

  const requestHeaders = withRenewalOutcome(request.headers, renewal.outcome);
  const { cleanUrl } = renewal;

  function forward(): NextResponse {
    const init = { request: { headers: requestHeaders } };

    return cleanUrl ? NextResponse.rewrite(cleanUrl, init) : NextResponse.next(init);
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return forward();
  }

  const decision = await routeGuard(request);

  // Redirects não renderizam página — devolve sem nonce/CSP.
  if (decision.headers.has("location")) {
    return decision;
  }

  const nonce = generateNonce();
  const csp = buildContentSecurityPolicy(nonce, process.env.NODE_ENV === "development");

  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(CSP_HEADER, csp);

  const response = forward();
  response.headers.set(CSP_HEADER, csp);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api|.*\\.\\w+$).*)", "/api/events/:path*"],
};
