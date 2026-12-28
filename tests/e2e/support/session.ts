import { createHmac } from "node:crypto";

import type { BrowserContext } from "@playwright/test";

import { E2E_BASE_URL, E2E_SESSION_SECRET } from "./environment";
import type { E2eUser } from "./fixtures";
import { overrideFlags } from "./feature-flags";

/**
 * Assina o cookie `suoac-user` como o servidor o faz (`session-signature.ts`):
 * `<payload em base64url>.<HMAC-SHA256 desse trecho em base64url>`, com o mesmo segredo que o
 * `playwright.config.ts` entrega ao servidor (`SESSION_SECRET` do ambiente, senao o fixo). O HMAC cobre o
 * payload ja codificado, nao o JSON cru.
 */
function signSessionForE2E(user: E2eUser["user"]): string {
  const encodedPayload = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
  const signature = createHmac("sha256", process.env.SESSION_SECRET ?? E2E_SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

export interface AuthenticateOptions {
  /** Evento escolhido no seletor, como o cookie `suoac-event` o guarda. */
  eventId?: string;
  theme?: "light" | "dark";
  /** O valor da flag do shell novo; ligada por padrao, porque e o que esta suite testa. */
  appShell?: boolean;
  /** O valor da flag da Visao geral nova; desligada por padrao, para `/dashboard` seguir na tela v1. */
  overview?: boolean;
}

/**
 * Abre uma sessao no contexto, sem passar pela tela de entrada: o login e coberto por
 * `login.spec.ts`, e aqui so interessa o que vem depois dele.
 *
 * O token de acesso e o que a API simulada usa para saber quem pergunta.
 */
export async function authenticateContext(
  context: BrowserContext,
  { user, accessToken }: E2eUser,
  { eventId, theme, appShell = true, overview = false }: AuthenticateOptions = {},
): Promise<void> {
  const cookie = (name: string, value: string) => ({ name, value, url: E2E_BASE_URL });

  await context.addCookies([
    cookie("suoac-user", signSessionForE2E(user)),
    cookie("suoac-access-token", accessToken),
    cookie("suoac-refresh-token", `${accessToken}-refresh`),
    ...(eventId ? [cookie("suoac-event", `${user.id}:${eventId}`)] : []),
    ...(theme ? [cookie("suoac-theme", theme)] : []),
  ]);
  await overrideFlags(context, { REDESIGN_APP_SHELL: appShell, REDESIGN_OVERVIEW: overview });
}
