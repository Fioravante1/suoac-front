# SUOAC — Fluxo de Autenticacao

**Versao:** 2.0
**Data:** 15/06/2026
**Escopo:** Autenticacao, sessao, protecao de rotas, troca de senha obrigatoria e autorizacao no frontend Next.js

---

## Indice

1. [Visao geral](#1-visao-geral)
2. [Arquitetura BFF](#2-arquitetura-bff)
3. [Fluxo de login](#3-fluxo-de-login)
   3.5. [Troca de senha obrigatoria (primeiro acesso)](#35-troca-de-senha-obrigatoria-primeiro-acesso)
4. [Fluxo de logout](#4-fluxo-de-logout)
5. [Gerenciamento de sessao](#5-gerenciamento-de-sessao)
6. [Protecao de rotas](#6-protecao-de-rotas)
7. [Contexto de autenticacao no client](#7-contexto-de-autenticacao-no-client)
8. [Validacao client-side](#8-validacao-client-side)
9. [Tratamento de erros](#9-tratamento-de-erros)
10. [Seguranca](#10-seguranca)
11. [Mapa de arquivos](#11-mapa-de-arquivos)
12. [Fronteira server/client no Next.js](#12-fronteira-serverclient-no-nextjs)
13. [Decisoes arquiteturais](#13-decisoes-arquiteturais)
14. [Testes](#14-testes)
15. [Limitacoes e evolucoes futuras](#15-limitacoes-e-evolucoes-futuras)

---

## 1. Visao geral

O SUOAC implementa autenticacao baseada em tokens JWT emitidos pelo backend, mas o **frontend
nunca manipula tokens em JavaScript**. O servidor Next.js atua como BFF (Backend for Frontend),
recebendo os tokens do backend e armazenando-os em cookies httpOnly inacessiveis ao navegador.

Resumo do modelo:

- O **backend** autentica credenciais e retorna tokens + dados do usuario no body da resposta.
- O **servidor Next.js** (Server Action) recebe essa resposta, cria cookies httpOnly e devolve o destino.
- O **navegador** abre o destino recarregando a pagina, para nada da conta anterior ficar em memoria.
- O **navegador** recebe os cookies automaticamente, mas nao tem acesso ao conteudo dos tokens.
- O **proxy** (ex-middleware do Next.js 16) verifica a existencia do cookie para proteger rotas.

```txt
Navegador                    Servidor Next.js (BFF)                Backend API
   |                                |                                  |
   |-- submit credenciais --------->|                                  |
   |                                |-- POST /auth/login ------------->|
   |                                |<-- { accessToken, user } --------|
   |                                |                                  |
   |                                |-- Set-Cookie: httpOnly --------->|
   |<-- destino + cookies ---------|                                  |
   |                                |                                  |
   |-- recarga: GET destino ------->|                                  |
   |                                |-- le cookie, renderiza SSR ----->|
   |<-- HTML com dados do usuario --|                                  |
```

---

## 2. Arquitetura BFF

### 2.1 O que e o BFF

BFF (Backend for Frontend) e um padrao onde o servidor do frontend atua como proxy entre o
navegador e a API real. No SUOAC, o servidor Node.js do Next.js desempenha esse papel.

### 2.2 Por que usar BFF

| Sem BFF                                  | Com BFF (SUOAC)                                  |
| ---------------------------------------- | ------------------------------------------------ |
| Tokens armazenados em `localStorage`     | Tokens armazenados em cookies httpOnly           |
| JavaScript do navegador acessa os tokens | JavaScript do navegador **nao** acessa os tokens |
| Vulneravel a XSS (roubo de token)        | Tokens inacessiveis mesmo com XSS                |
| Frontend conhece a URL da API            | Apenas o servidor conhece `API_BASE_URL`         |
| CORS entre frontend e backend            | Sem CORS — servidor faz fetch server-side        |

### 2.3 Responsabilidades

| Componente       | Responsabilidade                                                   |
| ---------------- | ------------------------------------------------------------------ |
| Backend API      | Validar credenciais, emitir tokens, revogar tokens                 |
| Servidor Next.js | Proxy de requisicoes, criar/destruir cookies, renderizar SSR       |
| Proxy (edge)     | Verificar existencia do cookie, redirecionar rotas                 |
| Navegador        | Enviar cookies automaticamente, renderizar UI, validar formularios |

---

## 3. Fluxo de login

### 3.1 Diagrama passo a passo

```txt
1. Usuario preenche e-mail e senha no formulario
2. React Hook Form valida client-side com Zod
3. Se valido, onSubmit chama signInAction() com as credenciais e o returnUrl da URL
4. signInAction() roda no SERVIDOR (Server Action):
   a. Re-valida os dados com signInSchema.safeParse()
   b. Chama httpClient<SignInResponseDto>("/auth/login", { method: "POST", body })
   c. Backend retorna { accessToken, refreshToken, user }
   d. createSession() seta 3 cookies no navegador
   e. Devolve { status: "success", firstName, redirectTo }
5. O formulario mostra "Bem-vindo, {nome}" e chama hardNavigate(redirectTo): a pagina recarrega
6. Proxy ve o cookie → permite acesso ao destino
7. RootLayout renderiza AppProviders:
   a. getSession() le o cookie suoac-user
   b. AuthProvider recebe os dados do usuario
8. PrivateLayout renderiza AppShell (sidebar + bottom nav)
9. DashboardPage usa useAuth() e exibe "Bem-vindo, {nome}!"
```

### 3.2 Server Action: `signInAction`

Arquivo: `src/pages/login/api/sign-in-action/sign-in-action.ts`

```ts
"use server";

export async function signInAction(input: SignInInput): Promise<SignInResult>;

type SignInResult = { status: "success"; firstName: string; redirectTo: string } | { status: "error"; message: string };
```

Comportamento:

1. Valida as credenciais com `signInSchema.safeParse()` (o mesmo schema do client).
2. Chama `POST /auth/login` via `httpClient`.
3. Em caso de sucesso, chama `createSession()` com os tokens e dados do usuario (incluindo a flag
   `mustChangePassword`) e devolve o primeiro nome e o destino.
4. Em caso de erro, devolve a mensagem para a tela: credencial recusada (401), espera por
   excesso de erros (429, com o prazo de `retryAfterSeconds`) ou falha inesperada.

O destino (`redirectTo`) e decidido no servidor:

- Se `user.mustChangePassword === true` → `/change-password`, ignorando o `returnUrl`.
- Caso contrario → `toInternalPath(returnUrl)`, ou `/dashboard` quando ele e recusado.

`toInternalPath` (`src/shared/lib/navigation`) interpreta o endereco com `new URL()`, compara a origem e
devolve caminho, query e ancora da URL ja interpretada. So caminho do proprio site e aceito.

### 3.3 Contrato com o backend

Endpoint: `POST /auth/login`

Request body:

```json
{
  "email": "coordenador@suoac.dev",
  "password": "<senha da conta>",
  "rememberMe": false
}
```

`rememberMe` e opcional (padrao `false`) e pede a sessao estendida; ver [5.1.1](#511-duracao-da-sessao-manter-conectado).

Response body (200):

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "extendedSession": false,
  "refreshExpiresIn": 604800,
  "user": {
    "id": "f8b6c15f-6ebf-4712-a8e3-930f0019c33a",
    "name": "Coordenador de Circuito",
    "email": "coordenador@suoac.dev",
    "role": "CIRCUIT_COORDINATOR",
    "isActive": true,
    "mustChangePassword": false,
    "circuitId": "2eb3651e-06c6-46d3-b141-16a616eae18a",
    "congregationId": null
  }
}
```

> `mustChangePassword` e opcional no contrato (tokens/usuarios antigos podem nao envia-la).
> Ausencia e tratada como `false`.

Response body (401):

```json
{
  "message": "Invalid credentials"
}
```

Response body (429), com erros seguidos de senha para o mesmo e-mail:

```json
{
  "statusCode": 429,
  "code": "LOGIN_THROTTLED",
  "message": "Muitas tentativas de login. Aguarde antes de tentar novamente.",
  "error": "Too Many Requests",
  "retryAfterSeconds": 30
}
```

A tela mostra a espera com `rateLimitMessage` (`src/shared/api/rate-limit`). O aceite de convite por quem ja tem
conta responde igual. O limite por IP tambem responde 429, sem `code` nem prazo.

DTO no frontend: `src/pages/login/api/sign-in-action/sign-in.dto.ts`

```ts
import type { User } from "@/entities/user";

export interface SignInResponseDto {
  accessToken: string;
  refreshToken: string;
  extendedSession?: boolean;
  refreshExpiresIn?: number;
  user: User;
}
```

### 3.4 Recarga da pagina depois da entrada

A action nao chama `redirect()`: a tela confirma a entrada pelo nome antes de sair, e o `redirect` faria
uma navegacao interna, que preserva o cache do React Query, o do roteador e o estado das telas. O
formulario usa `hardNavigate` (`src/shared/lib/navigation`), que recarrega a pagina e descarta tudo o
que a conta anterior carregou naquela aba.

A mesma regra vale para todo ponto que abre ou encerra sessao:

| Ponto                               | Como recarrega                                                         |
| ----------------------------------- | ---------------------------------------------------------------------- |
| Entrada e desvio do primeiro acesso | `hardNavigate(redirectTo)` no `SignInForm`                             |
| Confirmacao do autocadastro         | `hardNavigate` ao clicar em "Ir para o painel"                         |
| Aceite de convite                   | `redirect` da action e `hardNavigate` para as boas-vindas              |
| Redefinicao de senha pelo link      | `redirect` da action e `hardNavigate` para a confirmacao               |
| Sair                                | `signOut` / `SignOutForm` (ver [4](#4-fluxo-de-logout))                |
| Sessao expirada e troca obrigatoria | `redirectToSessionExpired` / `redirectToPasswordChangeRequired`        |
| Troca de senha                      | nao recarrega: a sessao e renovada para a mesma conta, e o cache serve |

As regras para codigo novo estao em `.claude/rules/server-state-e-api.md`, secao "Sessao e cache".

---

## 3.5 Troca de senha obrigatoria (primeiro acesso)

Usuarios criados via seed ou pela API recebem uma senha temporaria definida por um coordenador.
No primeiro acesso (ou apos um reset por admin) o backend marca `mustChangePassword: true` e
**bloqueia toda a API com 403** ate a senha ser trocada — exceto `POST /auth/change-password` e
`POST /auth/logout`. A obrigatoriedade e **imposta pelo servidor**; o front apenas reflete a
experiencia.

### 3.5.1 Diagrama

```txt
Login (senha temporaria) ──► 200 + user.mustChangePassword: true
        │  (createSession persiste a flag no cookie suoac-user)
        ▼
signInAction devolve /change-password → hardNavigate
        │  (qualquer outra rota e barrada pelo proxy / API responde 403)
        ▼
ChangePasswordForm → changePasswordAction → POST /auth/change-password
        │
        ▼
200 + NOVO par de tokens (mustChangePassword: false)
        │  (createSession substitui os tokens) → redirect(/dashboard)
        ▼
Acesso liberado
```

### 3.5.2 Imposicao em tres camadas

| Camada                | Papel                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `proxy.ts`            | Le `mustChangePassword` do cookie `suoac-user` e prende a navegacao em `/change-password` (cobre F5/URL forcada).               |
| `signInAction`        | Apos login com a flag, devolve `/change-password` como destino.                                                                 |
| Rede de seguranca 403 | `httpClient` propaga o 403; `useServerError`/`query-client` detectam e redirecionam (chamadas de API em paginas ja carregadas). |

### 3.5.3 Server Action: `changePasswordAction`

Arquivo: `src/features/change-password/api/change-password-action.ts`

```ts
"use server";

export async function changePasswordAction(
  _prevState: ChangePasswordState | undefined,
  formData: FormData,
): Promise<ChangePasswordState>;

interface ChangePasswordState {
  error?: string;
  field?: "currentPassword" | "newPassword"; // erro inline no campo correspondente
}
```

Comportamento:

1. Valida `currentPassword`, `newPassword` e `confirmPassword` com `changePasswordSchema`
   (nova senha 8–100 chars, confirmacao coincide, nova != atual).
2. Chama `POST /auth/change-password` com `{ currentPassword, newPassword }` (o `confirmPassword`
   nao vai ao backend).
3. Em caso de sucesso, `createSession()` **substitui** os tokens pelos novos (flag ja `false`).
4. `redirect(routes.dashboard)` **fora do try/catch**.
5. Mapeamento de erros (`mapChangePasswordError`, com early returns):

| Status / sinal                             | Retorno                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| `SESSION_EXPIRED_MESSAGE` (refresh falhou) | `{ error: SESSION_EXPIRED_MESSAGE }` → relogin                                 |
| `401` "Credenciais invalidas"              | `{ error: SESSION_EXPIRED_MESSAGE }` → relogin                                 |
| `401` "Senha atual incorreta"              | `{ field: "currentPassword", error: "Senha atual incorreta." }`                |
| `422`                                      | `{ field: "newPassword", error: "A nova senha deve ser diferente da atual." }` |
| `400`                                      | `{ error: "Verifique os campos e tente novamente." }`                          |
| outro                                      | `{ error: "Não foi possível alterar a senha. Tente novamente." }`              |

> **Importante:** substituir os tokens apos o 200 e obrigatorio. Continuar com o token antigo
> (que ainda carrega `mustChangePassword: true`) manteria o 403 ate ele expirar.

### 3.5.4 Rede de seguranca (403 global)

A constante `PASSWORD_CHANGE_REQUIRED_MESSAGE` (`src/shared/auth/constants`) corresponde a
mensagem do backend. A deteccao e o redirect espelham o fluxo de sessao expirada:

- `isPasswordChangeRequiredError` / `redirectToPasswordChangeRequired` em `shared/auth/session-redirect`
  (hard navigation para `/change-password`, compartilhando o gate `isRedirecting`).
- Consumido por `useServerError` (mutations) e pelo `query-client` (`onError`, `retry`,
  `throwOnError`).

A navegacao normal ja e coberta pelo proxy; o 403 e a rede de seguranca para chamadas de API
disparadas em paginas ja carregadas ou apos rotacao de token.

---

## 4. Fluxo de logout

### 4.1 Diagrama passo a passo

```txt
1. Usuario clica em "Sair"
2. SignOutForm (shell antigo, troca de senha) ou useSignOut (shell novo) chama signOut()
3. signOut() chama signOutAction() e, no fim, recarrega a pagina em "/login"
4. signOutAction() roda no SERVIDOR (Server Action):
   a. Le o access token do cookie
   b. Chama POST /auth/logout com Authorization: Bearer {token} (best-effort)
   c. deleteSession() remove os 3 cookies
   d. redirect("/login")
5. Proxy ve que nao ha cookie → permite acesso a "/login"
6. Pagina de login e renderizada
```

### 4.2 Server Action: `signOutAction`

Arquivo: `src/features/sign-in/api/sign-out-action.ts`

```ts
"use server";

export async function signOutAction(): Promise<void>;
```

Comportamento:

1. Le o access token do cookie via `getAccessToken()`.
2. Se o token existir, chama `POST /auth/logout` com o header `Authorization: Bearer {token}`.
3. A chamada ao backend e best-effort: se falhar (rede, token expirado), o erro e ignorado.
4. `deleteSession()` remove os 3 cookies independentemente do resultado da chamada ao backend.
5. `redirect(routes.login)` evita que a tela privada seja re-renderizada sem sessao, o que o
   `SessionGuard` anunciaria como sessao expirada.

Quem chama e `signOut` (`src/features/sign-in/lib/sign-out.ts`), que conclui a saida com
`hardNavigate(routes.login)`: a recarga descarta o que a conta carregou. Nao chame `signOutAction` direto.

A limpeza local tem prioridade sobre a revogacao remota. Mesmo que o backend esteja indisponivel,
o usuario consegue sair do sistema.

O logout encerra so a sessao deste dispositivo (ver 5.1.2): quem esta logado em outro aparelho
continua logado.

---

## 5. Gerenciamento de sessao

### 5.1 Cookies

O gerenciamento de sessao e feito via cookies no servidor Next.js. O modulo responsavel e
`src/shared/auth/session/session.ts`, que importa `"server-only"` para impedir uso acidental no
client.

| Cookie                | httpOnly | Conteudo                 | Proposito                                          |
| --------------------- | -------- | ------------------------ | -------------------------------------------------- |
| `suoac-access-token`  | sim      | JWT de acesso            | Autenticar requisicoes ao backend                  |
| `suoac-refresh-token` | sim      | JWT de refresh           | Renovar o access token (ver 5.1.3)                 |
| `suoac-user`          | nao      | JSON com dados do perfil | Disponibilizar dados do usuario no client          |
| `suoac-account`       | nao      | So o id da conta         | A aba parada perceber a troca de conta (ver 5.1.4) |

Configuracao dos cookies:

```ts
{
  httpOnly: true | false,       // conforme tabela acima
  secure: process.env.NODE_ENV === "production",  // HTTPS apenas em producao
  sameSite: "lax",              // protege contra CSRF em requests cross-origin
  path: "/",                    // disponivel em todas as rotas
  maxAge: lifetime.extended ? lifetime.refreshExpiresIn : undefined,  // ver 5.1.1
}
```

#### 5.1.1 Duracao da sessao ("Manter conectado")

O backend decide a duracao e a informa em toda resposta de autenticacao (`extendedSession` e
`refreshExpiresIn`, em segundos). `createSession` recebe esse par como `SessionLifetime`:

| Modo      | Origem                       | Refresh token | Cookies                                              |
| --------- | ---------------------------- | ------------- | ---------------------------------------------------- |
| Padrao    | login sem `rememberMe`       | 7 dias        | de sessao, sem `maxAge`: somem ao fechar o navegador |
| Estendido | login com `rememberMe: true` | 30 dias       | persistentes, `maxAge = refreshExpiresIn`            |

- O modo vale so para o dispositivo que o pediu: no backend ele fica na linha da sessao daquele
  dispositivo (ver 5.1.2), nunca no usuario. A renovacao (`/auth/refresh`) e a troca de senha o
  preservam, entao a sessao estendida e uma janela deslizante de 30 dias a cada uso.
- `toSessionLifetime(response)` le o par da resposta e, na duvida (campos ausentes ou invalidos),
  devolve o modo padrao: o cookie que some ao fechar o navegador, nunca o que persiste.
- Aceite de convite e confirmacao de autocadastro sempre abrem sessao padrao.
- A redefinicao de senha encerra as duas modalidades, em todos os dispositivos.

#### 5.1.2 Sessao por dispositivo

Cada login abre uma sessao propria no backend (tabela `sessions`, uma linha por dispositivo). O
`sid` dela viaja no access token e no refresh token; o front nao o le nem o guarda, so repassa os
tokens como sempre.

- Entrar em outro aparelho **nao** derruba a sessao dos demais: o "Manter conectado" de um
  computador sobrevive a um login no celular.
- `POST /auth/refresh` renova so a sessao do refresh token apresentado. Um token ja rotacionado
  recebe 401 sem derrubar a sessao, entao duas abas que renovam juntas nao se anulam: a sessao
  segue valida com o token que venceu.
- `POST /auth/logout` encerra so a sessao do dispositivo de quem saiu (ver 4).
- Redefinir ou trocar a senha, e o reset feito por um administrador, encerram **todas** as sessoes.
- Cada usuario guarda no maximo 10 sessoes; ao passar, as menos usadas caem. Quem for derrubado
  por isso ve o fluxo normal de sessao expirada.
- Sessao aberta antes do SUC-77 nao tem linha no backend: o refresh dela da 401 uma unica vez e a
  pessoa entra de novo.

#### 5.1.3 Renovacao com varias abas

Cada requisicao so enxerga os cookies que o navegador mandou nela. Quando duas abas renovam juntas, a
recusada nao tem como ler, no servidor, os cookies que a outra acabou de receber: so uma requisicao nova
os traz. Por isso a renovacao acontece no proxy (`renewSession`), antes de a Server Action ou o
Route Handler rodar:

```txt
Server Action ou Route Handler com o token de acesso vencido
  ├─ API renova         → 307 para o mesmo endereco, com os cookies novos
  ├─ API recusa         → espera (300 ms, depois 1 s) e 307 para o mesmo endereco
  │    ├─ voltou com outro token, da mesma conta → a requisicao segue
  │    ├─ voltou com os cookies de outra conta   → a pagina recarrega, sem chamar a API
  │    └─ voltou com o mesmo token, na 3a vez    → sessao encerrada: apaga os cookies → /login
  └─ API nao responde   → a tela avisa; a sessao fica como esta
```

O `307` faz o navegador reenviar metodo, corpo e cabecalhos. Como nada rodou ainda, nenhuma alteracao e
feita duas vezes. A tentativa vai no parametro `_renewal` do endereco (resumos da conta e do token, nunca
os valores), e o proxy o retira antes de a requisicao seguir.

As leituras de uma tela saem juntas (SUC-180) e dividem uma renovacao, porque a API limita `/auth/refresh`
por IP, somado ao login:

```txt
fetchRead (cabecalho x-suoac-defer-renewal), com o token vencido
  → o proxy nao renova: 401 SUOAC_RENEWAL_REQUIRED, com o endereco para tentar de novo
  → a primeira chama GET /api/auth/renewal, e as outras esperam por ela
       ├─ o proxy renova pelo caminho acima → cada leitura tenta de novo, uma vez
       └─ recusada ou sem resposta          → todas recebem o mesmo erro, tratado como sempre
```

Quem decide que o token venceu e o servidor: o navegador nao recebe o token nem o horario dele. A segunda
tentativa leva a anotacao `_renewal`, que confere a conta e impede nova renovacao, entao nao ha laco. Entre
abas, `navigator.locks` faz uma renovar por vez, e a que esperou encontra os cookies novos. Sem suporte, ou
com espera acima de 10 s, cada aba renova por si, e vale o caminho acima. Server Action e exportacao nao
entram na divisao: continuam renovando pelo proxy.

O `httpClient` ainda renova sozinho quando a API recusa um token que o proxy julgou valido. Se essa
renovacao for recusada, os cookies ficam, e o navegador vai a `/login?sessionExpired=true`: ali o proxy
confere a sessao e devolve a pessoa a pagina, ou encerra de vez.

#### 5.1.4 Troca de conta em outra aba

As abas dividem os cookies: quando outra conta entra, a aba parada mostraria uma conta e enviaria em nome
da outra. O `AccountGuard` (`shared/auth/account-sync`), montado em toda tela privada, evita isso:

| Situacao                                   | Como a aba parada descobre                  | O que ela faz      |
| ------------------------------------------ | ------------------------------------------- | ------------------ |
| Outra conta entrou                         | aviso pelo `BroadcastChannel`               | recarrega          |
| A pessoa saiu                              | aviso pelo `BroadcastChannel`               | vai para `/login`  |
| A mesma conta entrou de novo               | aviso com o mesmo id                        | nada               |
| Estava congelada, ou o navegador sem canal | ao ficar visivel, compara o `suoac-account` | recarrega se mudou |

O aviso leva so o id da conta e sai quando a tela privada monta, porque toda entrada termina numa tela
recarregada. Nao ha laco: quem recarrega monta com a conta dos cookies e avisa o mesmo id. A pagina fica
inerte (`inert`) no instante do aviso, para nenhum clique sair em nome da conta nova ate a recarga.

O `suoac-account` nao autoriza nada: o servidor so o grava e apaga, junto dos outros.

### 5.2 Por que `suoac-user` nao e httpOnly

O cookie `suoac-user` contem apenas dados de perfil publicos (nome, email, role) — **nenhum
segredo**. Ele nao e httpOnly para que o `AuthProvider` possa ser hidratado no client sem
necessidade de uma chamada extra ao servidor em cada navegacao.

Dados sensiveis (tokens) ficam exclusivamente nos cookies httpOnly e nunca sao acessiveis via
JavaScript.

### 5.3 Funcoes do modulo `session.ts`

| Funcao            | Assinatura                                                                                    | Descricao                                                |
| ----------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `createSession`   | `(accessToken, refreshToken, user: SessionUser, lifetime?: SessionLifetime) => Promise<void>` | Cria os 3 cookies; `lifetime` omitido vale sessao padrao |
| `getSession`      | `() => Promise<SessionUser \| null>`                                                          | Le e parseia o cookie `suoac-user`                       |
| `getAccessToken`  | `() => Promise<string \| null>`                                                               | Retorna o access token do cookie httpOnly                |
| `getRefreshToken` | `() => Promise<string \| null>`                                                               | Retorna o refresh token do cookie httpOnly               |
| `deleteSession`   | `() => Promise<void>`                                                                         | Remove os 3 cookies                                      |
| `hasSession`      | `() => Promise<boolean>`                                                                      | Verifica se o cookie de access token existe              |

### 5.4 Interface `SessionUser`

```ts
interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  circuitId: string;
  congregationId: string | null;
  mustChangePassword?: boolean; // troca obrigatoria no primeiro acesso (ausencia = false)
}
```

Esta interface e definida em `session.ts` e nao depende de `entities/user` para evitar
acoplamento entre shared e entities (regra FSD).

---

## 6. Protecao de rotas

### 6.1 Proxy (ex-middleware)

No Next.js 16, o middleware foi renomeado para **proxy**. O arquivo `proxy.ts` fica na raiz do
projeto e executa antes de cada requisicao que corresponda ao matcher.

Arquivo: `proxy.ts`

Logica:

```txt
Se NAO tem cookie "suoac-access-token":
  Se a rota NAO e publica (/login):
    → Redireciona para /login
  Senao:
    → Permite (NextResponse.next())

Se TEM cookie "suoac-access-token":
  Se mustChangePassword (lido do cookie suoac-user) e a rota != /change-password:
    → Redireciona para /change-password
  Se NAO ha pendencia e a rota e /login ou /change-password:
    → Redireciona para /dashboard

Caso contrario:
  → Permite a requisicao (NextResponse.next())
```

A logica usa early returns (sem ifs aninhados). A flag `mustChangePassword` e lida do cookie
`suoac-user` (nao-httpOnly); ausencia/JSON invalido e tratado como `false`.

### 6.2 Matcher

O proxy exclui rotas que nao precisam de protecao:

```ts
export const config = {
  matcher: ["/((?!_next/static|_next/image|api|.*\\.\\w+$).*)", "/api/:path*"],
};
```

Rotas excluidas:

| Padrao         | Motivo                                       |
| -------------- | -------------------------------------------- |
| `_next/static` | Assets estaticos gerados pelo Next.js        |
| `_next/image`  | Otimizacao de imagens do Next.js             |
| `api`          | Responde JSON; entra so pela renovacao       |
| `.*\.\w+$`     | Qualquer arquivo com extensao (icones, etc.) |

### 6.3 Rotas publicas vs protegidas

| Rota               | Tipo                 | Comportamento                                                                                                    |
| ------------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `/login`           | Publica              | Acessivel sem autenticacao. Redireciona para `/dashboard` se logado (ou `/change-password` se houver pendencia). |
| `/change-password` | Autenticada/especial | Requer cookie. So permanece aqui quem tem `mustChangePassword`; sem pendencia → `/dashboard`.                    |
| `/`                | Protegida            | Redireciona para `/dashboard`.                                                                                   |
| `/dashboard`       | Protegida            | Requer cookie. Redireciona para `/login` se nao autenticado, ou `/change-password` se pendente.                  |
| `/*`               | Protegida            | Qualquer outra rota segue a mesma regra.                                                                         |

### 6.4 Limitacao de seguranca do proxy

O proxy verifica apenas a **existencia** do cookie, nao sua validade. Ele e uma barreira
otimista — impede que usuarios claramente deslogados vejam paginas protegidas, mas nao garante
que o token seja valido.

A verificacao real de autorizacao deve acontecer:

- Nas **Server Actions** antes de executar mutacoes (verificar token com o backend).
- Em cada **Route Handler**, que responde `401` sem sessao (`createReadHandler`).
- Nos **Server Components** ao carregar dados (passar token como header ao backend).
- No **backend** ao receber cada requisicao (validar JWT, verificar permissoes).

---

## 7. Contexto de autenticacao no client

### 7.1 AuthProvider

Arquivo: `src/shared/auth/auth-context/auth-context.tsx`

O `AuthProvider` e um Client Component que recebe os dados do usuario como prop (injetados pelo
Server Component `AppProviders`) e os disponibiliza via React Context.

```txt
RootLayout (Server Component)
  └─ AppProviders (Server Component async)
       ├─ getSession() → le cookie suoac-user
       └─ AuthProvider user={session} (Client Component)
            └─ QueryProvider (Client Component)
                 └─ children
```

### 7.2 Hook `useAuth()`

```ts
const { user, isAuthenticated } = useAuth();
```

| Campo             | Tipo                  | Descricao                        |
| ----------------- | --------------------- | -------------------------------- |
| `user`            | `SessionUser \| null` | Dados do usuario logado, ou null |
| `isAuthenticated` | `boolean`             | `true` se `user !== null`        |

O hook de mais alto nivel `useAuthPermissions()` (`src/shared/auth/use-auth-permissions`) deriva
de `useAuth()` campos prontos como `userCircuitId`, `userCongregationId`, `isCircuitUser` e os
booleanos por role.

### 7.3 Tipo do usuario no contexto

O contexto usa diretamente a interface `SessionUser` (secao 5.4) — nao ha um tipo `AuthUser`
separado. `SessionUser` ja carrega `role: UserRole` e a flag `mustChangePassword`.

### 7.4 Por que `shared/auth` e nao `app/`

Pelas regras do FSD + ESLint boundaries, a camada `pages` nao pode importar de `app`. Como
paginas precisam do `useAuth()`, o contexto foi colocado em `shared/auth`, acessivel por todas
as camadas.

---

## 8. Validacao client-side

### 8.1 Schema Zod

Arquivo: `src/pages/login/model/sign-in-schema/sign-in-schema.ts`

```ts
const signInSchema = z.object({
  email: z.string().email("Por favor, insira um e-mail válido."),
  password: z.string().min(6, "A senha deve conter no mínimo 6 caracteres."),
});
```

### 8.2 React Hook Form

O formulario usa `useForm` com `zodResolver(signInSchema)`. A validacao ocorre no client antes
de chamar a Server Action, proporcionando feedback imediato ao usuario.

Erros de campo sao exibidos inline abaixo de cada `TextField`. O erro do servidor (banner) e
exibido acima dos campos com `role="alert"`.

### 8.3 Dupla validacao

O mesmo schema e usado tanto no client (React Hook Form) quanto no servidor (Server Action).
Isso garante que:

- O **client** impede submissoes invalidas com feedback instantaneo.
- O **servidor** revalida para impedir bypass (ex: requisicoes forjadas sem o formulario).

### 8.4 Politica de senha (SUC-79 e SUC-80)

Quem **define** senha — aceite de convite, autocadastro de circuito, redefinicao por link e troca
de senha — segue a politica abaixo. O login nao a aplica: o schema de entrada so exige que o campo
nao esteja vazio, para que quem cadastrou senha de 8 caracteres antes da mudanca continue entrando.

| Regra                | Valor                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Comprimento          | de 12 a 100 caracteres                                                                         |
| Composicao           | uma letra minuscula, uma maiuscula, um numero e um simbolo                                     |
| Simbolo              | qualquer caractere que nao seja letra, numero nem espaco (`[^\p{L}\p{N}\s]` com a flag `u`)    |
| Senhas ja existentes | nao ha troca forcada: a regra vale a partir do proximo cadastro, convite, troca ou redefinicao |

A fonte no front e `src/shared/lib/password-policy/` (`PASSWORD_MIN_LENGTH`, `PASSWORD_REQUIREMENTS`,
mensagens e `newPasswordSchema`), lida por todos os formularios e pelo medidor de forca, que conta
cinco requisitos. A fonte na API e `src/common/validators/password.constants.ts` do `suoac-back`; as
duas precisam andar juntas, e `password-policy.test.ts` compara a expressao do front com a da API.

---

## 9. Tratamento de erros

### 9.1 Erros na Server Action

| Cenario                           | Codigo HTTP | Mensagem retornada ao client                              |
| --------------------------------- | ----------- | --------------------------------------------------------- |
| Dados invalidos (safeParse falha) | —           | "Dados invalidos. Verifique os campos e tente novamente." |
| Credenciais incorretas            | 401         | "E-mail ou senha incorretos."                             |
| Erro inesperado (rede, 500, etc.) | qualquer    | "Ocorreu um erro inesperado. Tente novamente."            |

### 9.2 HttpError

Arquivo: `src/shared/api/http-client/http-client.ts`

```ts
class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
```

O `httpClient` lanca `HttpError` para qualquer resposta com status nao-OK. A mensagem e extraida
do campo `message` do body JSON do backend, com fallback para uma mensagem generica.

Sem resposta em 15 segundos (60 na exportacao de arquivo), lanca `ApiUnavailableError`, um `HttpError` com
mensagem propria. Numa alteracao, ela diz que nao se sabe se foi salva e pede para conferir antes de
tentar de novo. Nada e repetido depois do prazo, nem pelo TanStack Query.

### 9.3 Exibicao no formulario

```txt
┌─────────────────────────────────────┐
│ ⚠ E-mail ou senha incorretos.      │  ← .errorBanner (role="alert")
├─────────────────────────────────────┤
│ E-mail                              │
│ ┌─────────────────────────────────┐ │
│ │ seu.email@exemplo.com           │ │
│ └─────────────────────────────────┘ │
│                                     │
│ Senha                               │
│ ┌─────────────────────────────────┐ │
│ │ ••••••••                        │ │
│ └─────────────────────────────────┘ │
│                                     │
│             Esqueceu a senha?       │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │           Entrar                │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

O banner usa tokens do design system:

```css
.errorBanner {
  background-color: var(--suoac-color-critical-soft); /* #FDECEC */
  color: var(--suoac-color-critical); /* #D64545 */
  border-radius: var(--suoac-radius-sm); /* 8px    */
}
```

### 9.4 Erros na troca de senha

A tela `/change-password` distingue erro de campo (inline via `setError`) de erro global (banner):

| Cenario                                         | Tratamento no front                                          |
| ----------------------------------------------- | ------------------------------------------------------------ |
| `401` "Senha atual incorreta"                   | Inline no campo **senha atual** (`field: "currentPassword"`) |
| `422` nova == atual                             | Inline no campo **nova senha** (`field: "newPassword"`)      |
| `400` validacao                                 | Banner global                                                |
| `401` "Credenciais invalidas" / sessao expirada | Redireciona para `/login` (relogin)                          |

### 9.5 Sessao expirada e redirects globais

Quando a renovacao e recusada, o `httpClient` lanca `HttpError(401, SESSION_EXPIRED_MESSAGE)`. Os
cookies so sao apagados quando o proxy conclui que a sessao acabou (ver 5.1.3). A deteccao por **valor
de retorno** (`ActionResult.error`/`SessionState.error`) e confiavel em producao. No erro lancado por uma
Server Action, o Next.js sanitiza a mensagem no build e preserva o `digest`, que `HttpError` preenche e
`isSessionExpiredError` reconhece. A leitura por Route Handler responde `{ statusCode, message, code? }`, e o
`ReadError` guarda o `code` no mesmo `digest`. O modulo `shared/auth/session-redirect` centraliza a deteccao e o hard redirect:

| Sinal                              | Detector                        | Acao                                                      |
| ---------------------------------- | ------------------------------- | --------------------------------------------------------- |
| `SESSION_EXPIRED_MESSAGE`          | `isSessionExpiredError`         | `redirectToSessionExpired()` → `/login`                   |
| `PASSWORD_CHANGE_REQUIRED_MESSAGE` | `isPasswordChangeRequiredError` | `redirectToPasswordChangeRequired()` → `/change-password` |

Ambos sao consumidos por `useServerError` (mutations), `query-client` (queries) e pelo
`SessionGuard` (estado de sessao), e compartilham um unico gate (`isRedirecting`).

---

## 10. Seguranca

### 10.1 Tokens nunca expostos ao JavaScript

Os tokens JWT (`accessToken` e `refreshToken`) sao armazenados em cookies httpOnly. Isso
significa que:

- `document.cookie` **nao** lista esses cookies.
- Mesmo que exista uma vulnerabilidade XSS, o atacante nao consegue ler os tokens.
- Apenas o servidor Next.js (via `cookies()` de `next/headers`) acessa os valores.

### 10.2 `server-only`

No Next.js, Server Components e Client Components compartilham o mesmo codebase. Nada impede
visualmente que um Client Component importe um modulo que so deveria rodar no servidor. Sem
nenhuma protecao, o erro seria silencioso — o codigo compilaria, o bundler incluiria o modulo
no bundle do navegador, e:

- `cookies()` de `next/headers` lancaria erro em runtime no browser.
- `process.env.API_BASE_URL` retornaria `undefined` no client (sem prefixo `NEXT_PUBLIC_`).
- A logica de sessao inteira seria exposta no JavaScript que o usuario recebe.

O pacote `server-only` resolve isso. Ao adicionar `import "server-only"` no topo de um arquivo,
o Next.js **falha o build imediatamente** se qualquer Client Component tentar importar aquele
modulo — diretamente ou via barrel export. O erro e explicito e acontece em tempo de compilacao,
nao em runtime.

No SUOAC, os arquivos que usam `server-only` no fluxo de auth sao:

| Arquivo                                          | Motivo                                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `shared/api/http-client/http-client.ts`          | Contem `process.env.API_BASE_URL` (segredo server-side) e faz fetch direto ao backend |
| `shared/auth/session/session.ts`                 | Usa `cookies()` de `next/headers` para manipular cookies httpOnly                     |
| `shared/auth/refresh-session/refresh-session.ts` | Renova tokens via backend lendo/gravando cookies httpOnly                             |

Foi exatamente o `server-only` que revelou o problema do barrel export descrito na
[secao 12](#12-fronteira-serverclient-no-nextjs): quando o barrel `src/shared/api/index.ts`
re-exportava esses modulos junto com codigo client-safe, o `server-only` impediu o build e
forcou a separacao correta. Sem ele, o codigo teria compilado e falhado de formas mais dificeis
de diagnosticar.

### 10.3 `API_BASE_URL` nunca exposta

A variavel de ambiente `API_BASE_URL` nao tem prefixo `NEXT_PUBLIC_`, portanto so e acessivel
no servidor. O navegador nunca descobre a URL real da API — todas as requisicoes passam pelo
servidor Next.js.

### 10.4 `sameSite: "lax"`

Os cookies usam `sameSite: "lax"`, que impede o envio automatico em requisicoes cross-origin
POST (protecao contra CSRF). O cookie e enviado apenas em navegacoes top-level (cliques em
links) e em requisicoes same-origin.

### 10.5 `secure` em producao

Em producao (`NODE_ENV === "production"`), os cookies sao marcados como `secure`, exigindo HTTPS.
Em desenvolvimento, essa flag e desabilitada para permitir `http://localhost`.

### 10.6 Validacao server-side obrigatoria

A Server Action `signInAction` revalida os dados com Zod no servidor, mesmo que o client ja tenha
validado. Isso impede bypass da validacao por requisicoes forjadas.

### 10.7 Modelo de ameacas simplificado

| Ameaca                     | Mitigacao                                                 |
| -------------------------- | --------------------------------------------------------- |
| XSS (roubo de token)       | Tokens em cookies httpOnly — inacessiveis via JS          |
| CSRF                       | `sameSite: "lax"` impede envio cross-origin em POST       |
| Interceptacao de rede      | `secure: true` em producao exige HTTPS                    |
| Bypass de validacao        | Server Action revalida com Zod                            |
| Exposicao da URL da API    | `API_BASE_URL` sem `NEXT_PUBLIC_` — so server-side        |
| Import acidental no client | `import "server-only"` causa erro de build                |
| Token expirado             | Renovacao com rotacao, no proxy (ver 5.1.3)               |
| Token roubado via cookie   | httpOnly + secure + sameSite reduzem superficie de ataque |
| Dados entre contas na aba  | Entrar e sair recarregam a pagina (`hardNavigate`)        |
| Destino externo na entrada | `toInternalPath` valida a URL ja interpretada             |

---

## 11. Mapa de arquivos

### 11.1 Infraestrutura (shared)

Cada modulo fica no seu proprio subdiretorio com `index.ts` como API publica (regra FSD).

```txt
src/shared/api/
  http-client/
    http-client.ts        HTTP client server-side + HttpError + refresh on 401 (import "server-only")
    endpoints.ts          Mapa de endpoints { auth.login, auth.changePassword, ... }
    types.ts              ActionResult<T>, PaginatedResponse
    index.ts
  request-timeout/        Prazos, mensagens e deteccao de API sem resposta (client-safe)
  query-client/
    query-client.ts       TanStack Query client; trata sessao expirada e troca de senha
    query-keys.ts
    index.ts
  index.ts                Barrel — exporta APENAS modulos client-safe

src/shared/auth/
  session/                createSession/getSession/getAccessToken/getRefreshToken/... (import "server-only")
  refresh-session/        refreshSession() — rotation de tokens (import "server-only")
  session-renewal/        renewSession() — renovacao no proxy, com varias abas (import "server-only")
  renewal-outcome/        o que o proxy conta ao httpClient sobre a renovacao (import "server-only")
  account-sync/           AccountGuard — troca de conta e saida em outra aba ("use client")
  session-redirect/       deteccao + hard redirect (sessao expirada e troca de senha)
  session-guard/          SessionGuard + SessionExpiredOverlay ("use client")
  auth-context/           AuthProvider + useAuth ("use client")
  use-auth-permissions/   useAuthPermissions() ("use client")
  rbac/                   NavItem, filterNavItems, isCircuitRole
  constants/              SESSION_EXPIRED_MESSAGE, PASSWORD_CHANGE_REQUIRED_MESSAGE
  index.ts                Barrel publico (client-safe)

src/shared/config/
  routes/                 Mapa de rotas { home, login, changePassword, dashboard, events, ... }
  index.ts                Barrel publico
```

### 11.2 Entidades (entities)

```txt
src/entities/user/
  model/user.ts           Tipos User e UserRole
  index.ts                Barrel — exporta types
```

### 11.3 Features (features)

```txt
src/features/sign-in/
  api/
    sign-out-action.ts      Server Action de logout ("use server")
  lib/
    sign-out.ts             signOut() — chama a action e recarrega em /login
  ui/
    sign-out-form.tsx       Formulario de saida ("use client")
  index.ts                  Barrel — exporta signOut e SignOutForm

src/pages/login/
  api/sign-in-action/       Server Action de login ("use server") e DTO da resposta
  model/                    Schema Zod de validacao
  ui/sign-in-form/          Formulario de login ("use client")

src/features/change-password/
  api/
    change-password-action.ts   Server Action de troca de senha ("use server")
    change-password.dto.ts       DTO da resposta (novos tokens + user)
  model/
    change-password-schema.ts    Schema Zod (atual/nova/confirmacao)
  ui/
    change-password-form.tsx     Formulario de troca ("use client")
    change-password-form.module.css
    change-password-form.test.tsx
  index.ts                       Barrel — exporta ChangePasswordForm
```

### 11.4 Providers (app)

```txt
src/app/providers/
  app-providers.tsx       Server Component async — getSession() + AuthProvider
  query-provider.tsx      Client Component — QueryClientProvider
```

### 11.5 Rotas (Next.js App Router)

```txt
app/
  layout.tsx              RootLayout — <AppProviders>
  page.tsx                Redireciona "/" para "/dashboard"
  (auth)/
    layout.tsx            Layout visual para rotas de autenticacao
    login/
      page.tsx            Exporta LoginPage de @/pages/login
  change-password/
    page.tsx              Exporta ChangePasswordPage de @/pages/change-password (tela focada, sem AppShell)
  (private)/
    layout.tsx            Layout autenticado — <AppShell>
    dashboard/
      page.tsx            Exporta DashboardPage de @/pages/dashboard

src/pages/change-password/
  ui/change-password-page.tsx   Tela "Defina sua senha" (layout 2 colunas, espelha o login)
  index.ts

src/widgets/app-shell/
  ui/
    app-shell/            Server Component — sidebar + main + bottom nav
    desktop-sidebar/      Client Component — navegacao desktop + logout
    mobile-bottom-nav/    Client Component — navegacao mobile + logout
  index.ts                Barrel — exporta AppShell

proxy.ts                  Protecao de rotas (edge)
```

---

## 12. Fronteira server/client no Next.js

### 12.1 O problema dos barrel exports

No Next.js, Client Components e Server Components coexistem na mesma arvore. Quando um barrel
(`index.ts`) re-exporta modulos server-only junto com modulos client-safe, o bundler tenta incluir
tudo no bundle do client, causando erro.

Exemplo do problema:

```ts
// src/shared/api/index.ts — ERRADO
export { createQueryClient } from "./query-client"; // client-safe
export { httpClient } from "./http-client"; // import "server-only" ← BOOM
export { getSession } from "./session"; // import "server-only" ← BOOM
```

Quando `query-provider.tsx` (`"use client"`) importa de `@/shared/api`, o bundler resolve o
barrel inteiro e encontra os imports de `server-only`, causando erro de build.

### 12.2 A solucao adotada

Barrels exportam **apenas** codigo client-safe. Modulos server-only sao importados diretamente
pelo caminho especifico:

```ts
// Server Action — importa direto os modulos server-only
import { httpClient } from "@/shared/api/http-client";
import { createSession } from "@/shared/auth/session";

// Client Component — importa pelo barrel client-safe
import { createQueryClient } from "@/shared/api";
```

### 12.3 Impacto no Steiger (FSD)

O Steiger (validador FSD) possui a regra `no-public-api-sidestep` que proibe imports que
contornam o barrel. Como os imports diretos sao necessarios por limitacao do Next.js, a regra
e desabilitada para arquivos que precisam importar modulos server-only:

```js
// steiger.config.mjs
{
  files: [
    "src/**/api/*-action.ts",
    "src/**/api/*.queries.ts",
    "src/**/api/**/*-query.ts",
    "src/app/providers/**",
    "src/pages/**/ui/**",
  ],
  rules: {
    "fsd/no-public-api-sidestep": "off",
  },
}
```

Essa excecao e estritamente scoped:

- `src/**/api/*-action.ts` — Server Actions que importam httpClient/session
- `src/**/api/*.queries.ts` e `**/*-query.ts` — queries que importam o http-client
- `src/app/providers/**` — AppProviders que importa getSession
- `src/pages/**/ui/**` — Paginas que importam Server Actions diretamente

A protecao arquitetural permanece ativa para todos os outros arquivos do projeto. Observacao: o
caso da feature `change-password` mostrou o outro lado da regra — `SESSION_EXPIRED_MESSAGE` faz
parte da API publica `@/shared/auth`, entao deve ser importado de la (e nao de
`@/shared/auth/constants`), sob pena de `no-public-api-sidestep`.

---

## 13. Decisoes arquiteturais

### 13.1 Por que nao NextAuth/Auth.js

O SUOAC usa um backend proprio que emite tokens JWT. NextAuth e projetado para OAuth providers
e sessoes gerenciadas por ele mesmo. Integrar NextAuth com um backend customizado adicionaria
complexidade sem beneficio real.

### 13.2 Por que Server Actions para alterar e Route Handlers para ler

Server Actions sao funcoes que rodam no servidor e podem ser chamadas diretamente de Client
Components. Vantagens:

- Nao precisam de `fetch` manual no client.
- Tipagem end-to-end (TypeScript infere o tipo de retorno).
- Integram com `redirect()`, `revalidatePath()` e `cookies()`.
- Sao a abordagem recomendada pelo Next.js para mutacoes.

Para leitura elas nao servem: o navegador as despacha uma por vez, e as consultas de uma tela viram fila. As
leituras do navegador sao rotas `GET` em `app/api/**`, consumidas com `fetchRead` no TanStack Query (SUC-180).
As consultas que ainda usam Server Action sao so das telas antigas, que saem no SUC-114.

### 13.3 Por que `suoac-user` nao e httpOnly

O cookie de usuario contem apenas dados de perfil (nome, email, role). Nao contem segredos.
Tornar httpOnly exigiria uma chamada extra ao servidor em cada renderizacao para obter os dados
do usuario no client. A abordagem atual permite que o `AuthProvider` seja hidratado diretamente
a partir do cookie.

### 13.4 Por que o logout e best-effort

Se a chamada `POST /auth/logout` ao backend falhar (rede, timeout, token ja expirado), o logout
local ainda acontece: os cookies sao removidos e o usuario e redirecionado. A alternativa seria
bloquear o logout ate o backend confirmar, o que criaria uma experiencia ruim quando o backend
estiver indisponivel.

### 13.5 Por que validar duas vezes (client + server)

- **Client**: UX rapida — erros inline sem roundtrip.
- **Server**: Seguranca — impede bypass por requisicoes forjadas (curl, Postman, XSS).

O mesmo schema Zod e reutilizado em ambos os lados.

---

## 14. Testes

### 14.1 Testes do formulario

Arquivo: `src/pages/login/ui/sign-in-form/sign-in-form.test.tsx`

| Teste                                                 | Tipo         |
| ----------------------------------------------------- | ------------ |
| Renderiza os campos e o botao corretamente            | Renderizacao |
| Exibe erros de validacao ao submeter formulario vazio | Validacao    |
| Valida formato de e-mail                              | Validacao    |
| Chama signInAction com dados validos                  | Integracao   |
| Exibe erro do servidor quando a action retorna erro   | Erro         |
| Abre o destino recarregando a pagina                  | Navegacao    |

A troca de conta na mesma aba, a recarga e o destino recusado sao cobertos no navegador por
`tests/e2e/session-navigation.spec.ts`.

A Server Action e mockada via `vi.mock("../../api")` para isolar o teste do
servidor e do backend.

### 14.2 Testes do HTTP client

Arquivo: `src/shared/api/http-client/http-client.test.ts`

| Teste                                                           | Tipo    |
| --------------------------------------------------------------- | ------- |
| Faz requisicao GET e retorna dados                              | Sucesso |
| Faz requisicao POST com body JSON                               | Sucesso |
| Lanca HttpError para resposta nao-ok com mensagem do backend    | Erro    |
| Lanca HttpError com mensagem padrao quando body nao tem message | Erro    |

Os modulos `server-only` e `fetch` sao mockados.

### 14.3 Testes da sessao

Arquivo: `src/shared/auth/session/session.test.ts`

| Teste                                                   | Tipo        |
| ------------------------------------------------------- | ----------- |
| createSession seta 3 cookies com os valores corretos    | Criacao     |
| getSession retorna usuario quando cookie existe         | Leitura     |
| getSession retorna null quando cookie nao existe        | Leitura     |
| getSession retorna null quando cookie tem JSON invalido | Erro        |
| getAccessToken retorna token quando cookie existe       | Leitura     |
| getAccessToken retorna null quando cookie nao existe    | Leitura     |
| deleteSession limpa os 3 cookies                        | Remocao     |
| hasSession retorna true/false conforme cookie           | Verificacao |

Os modulos `server-only` e `next/headers` (`cookies()`) sao mockados.

### 14.4 Testes da troca de senha

| Arquivo                                                            | Cobertura                                                                  |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `features/change-password/api/change-password-action.test.ts`      | Endpoint/payload, troca de sessao, redirect, mapeamento 400/401/422/sessao |
| `features/change-password/ui/change-password-form.test.tsx`        | Render, validacao, erro por campo vs banner, chamada da action             |
| `features/change-password/model/change-password-schema.test.ts`    | Regras do schema (min 8, confirmacao, nova != atual)                       |
| `pages/change-password/ui/change-password-page.test.tsx`           | Render da tela, instrucao, botao "Sair da conta"                           |
| `shared/auth/session-redirect/session-redirect.test.ts`            | `isPasswordChangeRequiredError` + `redirectToPasswordChangeRequired`       |
| `shared/lib/use-server-error` e `shared/api/query-client` (testes) | Redirect para `/change-password` no sinal de 403                           |

---

## 15. Limitacoes e evolucoes futuras

### 15.1 Ja implementado (desde a v1.0 deste doc)

| Recurso                     | Onde                                                                |
| --------------------------- | ------------------------------------------------------------------- |
| Refresh token rotation      | `shared/auth/session-renewal` (proxy) + reserva no `httpClient`     |
| Interceptor de 401 global   | `httpClient` tenta refresh e, se recusado, sinaliza sessao expirada |
| Feedback de sessao expirada | `SessionGuard` + `SessionExpiredOverlay` + `session-redirect`       |
| Troca de senha obrigatoria  | Secao 3.5 (proxy + `change-password` + rede de seguranca 403)       |
| Hook de permissoes por role | `useAuthPermissions` (`shared/auth/use-auth-permissions`)           |

### 15.2 Limitacoes atuais

| Limitacao                                                         | Impacto                                                                             |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Proxy verifica existencia do cookie + flag, nao validade do token | Token adulterado/expirado nao e detectado no proxy (validacao real fica no backend) |
| Proxy nao diferencia rotas por role                               | Autorizacao por papel depende de backend/UI                                         |
| Nao ha Data Access Layer (DAL)                                    | Server Components nao revalidam sessao antes de carregar dados                      |

### 15.3 Evolucoes planejadas

1. **DAL (Data Access Layer)**: Criar `verifySession()` que valida o token antes de carregar
   dados em Server Components, com `cache()` do React para deduplicar na mesma requisicao.

2. **Protecao por role no proxy**: Expandir o proxy para redirecionar com base na role do cookie
   `suoac-user` (ex: congregacao nao acessa rotas exclusivas de circuito).

3. **Migrar para `unauthorized()` + `unauthorized.tsx`**: quando a flag `experimental.authInterrupts`
   do Next.js estabilizar, substituir o mecanismo de `session-redirect`/`SessionGuard`.
