# SUOAC Frontend

Frontend do **SUOAC — Sistema Unificado de Ônibus para Assembleias e Congressos**.

O projeto implementa a interface web responsiva do sistema, com foco mobile-first, organização
operacional, controle de eventos, passageiros, pagamentos e dashboards.

---

## Stack

- Node.js `v24.x`
- Yarn `v1.x`
- Next.js `16.4.6` com App Router
- React `19.2.4`
- TypeScript com `strict: true`
- TanStack Query para server state
- React Hook Form + Zod para formulários
- CSS Modules + CSS Custom Properties para estilos
- Vitest + React Testing Library para testes unitários
- ESLint Flat Config + Prettier
- Feature-Sliced Design validado com Steiger
- `eslint-plugin-boundaries` para feedback arquitetural no editor

---

## Documentação

Leia estes arquivos antes de implementar funcionalidades:

- [Requisitos](docs/product/SUOAC_REQUISITOS_v2.md)
- [ERD](docs/product/SUOAC_ERD.md)
- [Identidade Visual](docs/design/SUOAC%20%E2%80%94%20Identidade%20Visual%20Oficial.md)
- [Arquitetura Frontend FSD](docs/architecture/SUOAC_ARQUITETURA_FRONTEND_FSD.md)

Para alterações no Next.js, consulte também a documentação local instalada:

```bash
node_modules/next/dist/docs/
```

---

## Instalação

```bash
yarn install
```

---

## Desenvolvimento

```bash
yarn dev
```

A aplicação roda em:

```text
http://localhost:3000
```

---

## Variáveis de ambiente

Definidas em `.env.local` (local) e no painel da Vercel (deploy). Variáveis sem o
prefixo `NEXT_PUBLIC_` só existem no servidor.

| Variável         | Descrição                                                                 |
| ---------------- | ------------------------------------------------------------------------- |
| `API_BASE_URL`   | URL base da API backend.                                                  |
| `SESSION_SECRET` | Segredo HMAC que assina o cookie de sessão (`suoac-user`). Ver abaixo.    |
| `BFF_SECRET`     | Segredo compartilhado com a API para repassar o IP do visitante (SUC-47). |
| `FLAGS`          | Chave do Vercel Flags usada pelo `vercelAdapter()`. Gerada pela Vercel.   |
| `FLAGS_SECRET`   | Segredo do Flags SDK (Flags Explorer e precompute). Gerado pela Vercel.   |

`FLAGS` e `FLAGS_SECRET` são sincronizadas com `vercel env pull`.

### `SESSION_SECRET`

O cookie de sessão do usuário é assinado com HMAC-SHA256 para ser à prova de
adulteração (impede editar `circuitId`/`role` no navegador para escalar acesso).
É **obrigatório** em todos os ambientes; sem ele o login falha e nenhuma sessão é
considerada válida (fail-closed).

Gere um valor aleatório forte e cadastre na Vercel (Production, Preview e
Development) e no seu `.env.local`:

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))'
```

> Trocar o valor invalida todas as sessões ativas (usuários precisam logar de novo).

### `BFF_SECRET`

O frontend funciona como BFF: todas as chamadas à API saem do servidor Next (`httpClient` e `refreshSession`). Sem repassar o IP real do visitante, a API enxergaria apenas o IP de egresso da Vercel e todos os usuários dividiriam o mesmo balde de rate limit (SUC-47).

Quando `BFF_SECRET` está definida, o BFF lê o IP do visitante (`x-vercel-forwarded-for` → `x-real-ip` → primeiro IP de `x-forwarded-for`) e envia `X-BFF-Secret` + `X-Client-IP` em toda requisição à API. A API só confia em `X-Client-IP` quando o segredo bate em tempo constante.

- **Valor:** mínimo 32 caracteres, **idêntico** ao `BFF_SECRET` do `suoac-back` no Coolify (um valor por ambiente — Production e Preview/Staging).
- **Sem a variável (local ou durante rollout):** o BFF omite os headers e a API cai no fallback `request.ip`, sem quebrar o funcionamento.

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'
```

## Feature flags

Usamos o [Flags SDK](https://flags-sdk.dev) (`flags/next`) com o provedor **Vercel Flags**
(`@flags-sdk/vercel`). As flags são declaradas em `src/shared/feature-flags/`,
expostas via `@/shared/feature-flags` e avaliadas server-side (`await flag()`).
Por dependerem de APIs server-only (`async_hooks`), são mantidas fora de `@/shared/config`
(consumido por Client Components) e só devem ser importadas em Server Components.

| Flag                      | Tipo    | Descrição                                                                                                                                                                         |
| ------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REDESIGN_APP_SHELL`      | boolean | Shell novo da área autenticada e, com ele, a Visão geral nova em `/dashboard`. Desligada por padrão; ligada em staging e, em produção, só no fim do redesign. Remoção no SUC-114. |
| `SHOW_PENDING_MENU_ITEMS` | boolean | Exibe itens de menu cujas páginas ainda não foram implementadas (Financeiro, Configurações).                                                                                      |

Os valores das flags são gerenciados no painel do Vercel Flags (ou via `vercel flags`),
por ambiente (production/preview/development).

---

## PWA (instalável no celular)

O SUOAC é instalável como Progressive Web App (SUC-84), sem loja de aplicativos:

- **Manifest e ícones**: gerados via `app/manifest.ts` (`src/app/config/manifest.ts`), ícones em `public/icons/` (`192x192`, `512x512` e `maskable 512x512`) e `app/apple-icon.png` (`180x180` para iOS).
- **Service Worker (`public/sw.js`) e privacidade**: registrado em produção por `PwaRegistrar` (`src/app/providers/pwa-registrar.tsx`), servido com `Cache-Control: no-cache, no-store, must-revalidate` em `next.config.ts`.
  - **Entra no cache**: apenas assets públicos imutáveis (`/_next/static/*` e `/icons/*`) e a página estática `public/offline.html` (exibida quando a navegação falha sem rede).
  - **Nunca entra no cache**: páginas HTML autenticadas, Server Actions, rotas `/api/*` ou qualquer resposta com dados de passageiros/financeiro — preservando a sessão por cookie `HttpOnly` e impedindo vazamento entre usuários.
- **CSP por nonce**: `content-security-policy.ts` declara `worker-src 'self'` e `manifest-src 'self'` explicitamente (obrigatório sob `script-src ... 'strict-dynamic'`).
- **Limites no iOS (Safari)**: a instalação é manual via _Compartilhar → Adicionar à Tela de Início_, sem prompt automático do navegador; o app abre em modo `standalone` com `apple-icon.png`. Modo offline completo (leitura/escrita sem rede) está fora do escopo atual.

---

## Arquitetura

O projeto segue **Feature-Sliced Design**.

```text
app/                  # Next.js App Router
pages/                # placeholder para evitar uso do Pages Router legado
src/
  app/                # FSD App layer: providers, config, bootstrap, tokens
  pages/              # FSD Pages layer: telas de produto
  widgets/            # blocos grandes de interface
  features/           # ações de usuário com valor de negócio
  entities/           # conceitos de domínio
  shared/             # base técnica e UI genérica
```

Regra de dependência:

```text
app -> pages -> widgets -> features -> entities -> shared
```

Arquivos em `/app` devem ser finos e apenas conectar rotas do Next às pages FSD.

Exemplo:

```tsx
// app/(private)/dashboard/page.tsx
export { default } from "@/pages/dashboard";
```

---

## Validação Arquitetural

O projeto usa duas camadas de validação:

- `eslint-plugin-boundaries`: acusa violações no editor e em `yarn lint`
- Steiger: valida FSD em `yarn architecture:check`

Rodar validação arquitetural:

```bash
yarn architecture:check
```

---

## Scripts

```bash
yarn dev                 # inicia o servidor de desenvolvimento
yarn build               # build de produção
yarn start               # inicia build de produção
yarn lint                # ESLint
yarn lint:fix            # ESLint com autofix
yarn format              # formata com Prettier
yarn format:check        # checa formatação
yarn typecheck           # TypeScript sem emit
yarn api:sync            # atualiza o contrato da API (develop do suoac-back, ou o caminho informado) e gera os tipos
yarn api:types           # gera os tipos a partir do contrato versionado
yarn api:types:check     # confere se os tipos gerados estão em dia
yarn test                # Vitest em watch mode
yarn test:unit           # testes unitários em modo run
yarn test:coverage       # cobertura de testes
yarn architecture:check  # valida FSD com Steiger
yarn test:e2e            # E2E funcional com Playwright (fora do check)
yarn test:visual         # regressão visual, no contêiner do Playwright (fora do check)
yarn test:visual:update  # regrava as baselines visuais
yarn run check           # validação completa
yarn validate            # alias seguro para yarn run check
```

Observação: em Yarn v1, `yarn check` pode chamar um comando interno do Yarn. Use `yarn run check`
ou `yarn validate`.

---

## Testes

Nesta fase inicial, o projeto usa apenas testes unitários.

Regras:

- Testes co-localizados com o arquivo testado
- Padrão: `*.test.ts` ou `*.test.tsx`
- Setup global em `tests/setup/vitest.setup.ts`

Exemplo:

```text
src/pages/home/ui/home-page.tsx
src/pages/home/ui/home-page.test.tsx
```

### Regressão visual

`yarn test:visual` compara capturas das telas redesenhadas (`tests/e2e/*.visual.spec.ts`) com as
baselines de `tests/e2e/__screenshots__/`, nos temas claro e escuro e em três larguras: celular
(390px), tablet (820px) e desktop (1280px). Não entra em `yarn run check`.

- **Roda sempre no contêiner.** O script sobe a imagem oficial do Playwright, na mesma versão do
  `@playwright/test` do `package.json`, porque baseline depende de sistema, fonte e navegador.
  Precisa de Docker, e a primeira execução baixa a imagem. O CI roda o mesmo comando, então o
  resultado é o mesmo na sua máquina e lá.
- **Tolerância zero.** Qualquer pixel diferente falha. Afrouxar só com caso concreto, registrado no
  card.
- **Quando falha**, o diff fica em `test-results/` (esperado, obtido e diferença) e, no CI, no
  artefato `visual-diff` do job _Visual Regression_.
- **Atualizar a baseline** é `yarn test:visual:update`. O diff das imagens se revisa uma a uma, como
  código: nada de regravar tudo para o teste passar. Commite as imagens junto com a mudança que as
  alterou.
- **Upgrade do Playwright** muda a imagem e, quase sempre, os pixels: regrave as baselines no mesmo
  PR do upgrade.
- Telas novas do redesign entram aqui junto com a fatia; telas ainda não redesenhadas não têm
  baseline, porque vão morrer no corte.

### Acessibilidade

`yarn test:e2e` também varre a Visão geral nova com o axe (`@axe-core/playwright`), nos mesmos temas e
larguras. Violação séria ou crítica falha, e regra que o axe não conseguiu avaliar também. Tela nova
do redesign usa `expectNoBlockingViolations`, de `tests/e2e/support/accessibility.ts`.

---

## Fluxo de Trabalho

### Branches

O projeto usa duas branches protegidas:

- **`main`** — branch de produção. Recebe merges apenas de `develop`.
- **`develop`** — branch de desenvolvimento. Toda nova tarefa parte dela.

Para trabalhar em uma funcionalidade ou correção:

1. Crie uma branch a partir de `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feat/minha-feature
   ```
2. Desenvolva, faça commits e rode `yarn run check` antes de finalizar.
3. Abra um PR para `develop`.
4. Após aprovação e merge em `develop`, abra um PR de `develop` para `main` quando for
   preparar uma release.

### Proteção de branches

As branches `main` e `develop` possuem as seguintes regras:

| Regra               | Descrição                                           |
| ------------------- | --------------------------------------------------- |
| PR obrigatório      | Não é permitido push direto; todo merge requer PR   |
| Revisão obrigatória | PRs de colaboradores precisam de aprovação do owner |
| Force push restrito | Apenas o owner do repositório pode fazer force push |

PRs abertos pelo owner do repositório não precisam de revisor.

### CI (GitHub Actions)

Todo push e PR para `main` ou `develop` aciona a pipeline de CI:

```text
lint ──────────┐
typecheck ─────┤
test ──────────┼──▶ build ──▶ deploy-production (só em push para main)
architecture ──┘
e2e
visual
```

- **lint** — ESLint + Prettier (`yarn lint` + `yarn format:check`)
- **typecheck** — tipos gerados da API (`yarn api:types:check`) + TypeScript (`yarn typecheck`); avisa, sem falhar, quando o
  contrato versionado difere da `develop` do `suoac-back`
- **test** — Vitest com coverage (`yarn test:coverage`)
- **architecture** — Steiger FSD (`yarn architecture:check`)
- **e2e** — Playwright (`yarn test:e2e`), em paralelo aos demais
- **visual** — regressão visual (`yarn test:visual`), em paralelo aos demais
- **build** — Next.js production build (`yarn build`), executa somente após os 4 primeiros checks
- **deploy-production** — `vercel deploy --prod`, só em push para `main` e depois do `build`. O
  auto-deploy da Vercel em `main` fica desligado pelo `vercel.json`, para não duplicar

A configuração fica em `.github/workflows/ci.yml`.

---

## Qualidade

Antes de concluir qualquer alteração de código, rode:

```bash
yarn run check
```

Esse comando executa:

- TypeScript
- ESLint
- Steiger
- Vitest
- Prettier check

---

## Regras Para Assistentes

As instruções de trabalho para agentes ficam em:

- [AGENTS.md](AGENTS.md)
- [CLAUDE.md](CLAUDE.md)
- [GEMINI.md](GEMINI.md)
