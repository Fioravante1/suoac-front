# design-sync: notas do repositório

Notas para a próxima sincronização do design system "SUOAC" no claude.ai
(`.design-sync/artifact.json`). Valem junto de `.design-sync/config.json`.

## Como este repo é compilado

- **Não há Storybook nem `dist/`.** O suoac-front é um app Next.js. O conversor sintetiza a entrada a
  partir de todo `.tsx` de `src/shared/ui` (`srcDir`). O `"entry": "./dist/index.js"` da config
  **aponta para um arquivo que não existe de propósito**: é o que faz o conversor achar a raiz do
  repo (sobe até o `package.json`) e cair na entrada sintetizada. Os avisos `[NO_DIST]` no log são
  esperados.
- **Tokens:** `cssEntry: app/globals.css`, anexado ao `_ds_bundle.css`. Os temas são
  `html[data-theme="dark"]` e `html[data-theme="system"]`, como no app.
- **Fonte:** no app, a Geist e a variável `--font-geist-sans` vêm do `next/font/google`
  (`app/layout.tsx`), que o design system não executa. Sem a variável, `--suoac-font-family-sans`
  inteira fica inválida e tudo cai na fonte padrão do navegador (serifada). Por isso existe
  `.design-sync/app-shell.css` (Google Fonts + `--font-geist-sans`/`--font-geist-mono`), puxado pelo
  módulo `.design-sync/app-shell.ts` em `extraEntries`. Se o `layout.tsx` trocar de fonte, atualize os
  dois.
- **Providers das prévias:** `ThemeProvider` (`initialPreference: null`) por fora e `ToastProvider`
  por dentro, a mesma ordem do `AppProviders`. O `ThemeToggle` lança erro sem `ThemeProvider`.
- `extraEntries` também expõe `useTheme` (`src/shared/theme/theme-context`) e `useToast`
  (`src/shared/ui/toast/use-toast.ts`), que ficam em `.ts` e a entrada sintetizada (só `.tsx`) não
  pega.
- O React do bundle é o 19.2.4 do repo. O `ModalNext` usa `useEffectEvent` (React 19.2): numa página
  com React 18 ele quebra.
- Instalação: `yarn install --frozen-lockfile` (Yarn v1). As dependências do conversor ficam em
  `.ds-sync/` (`npm i esbuild ts-morph @types/react playwright@1.64.0`). O Playwright 1.64.0 casa
  com o Chromium 1248 já em cache, que é o do `@playwright/test` do repo.

## Escopo decidido pelo usuário (18/12/2026, SUC-98)

- **Fora do design system:** os v1 que têm par `-next` (`Modal`, `TextField`, `PasswordField`), os
  primitivos de tabela (`Table`, `TableBody`, `TableCell`, `TableHead`, `TableHeader`, `TableRow`,
  `TableWrapper`: a regra do projeto manda usar `DataTable`) e os internos do toast (`Toaster`,
  `ToastItem`). Continuam no bundle, só não viram componente documentado.
- **Guia de uso (`guidelinesGlob: ["docs/design/guia-de-uso.md"]`):** é o `project/README.md` que
  o artifact tinha, feito à mão antes da primeira sincronização, salvo no repo e publicado como
  `guidelines/docs/design/guia-de-uso.md`. Ele é a fonte agora: mude o guia no repo, nunca no
  artifact. Não pode ficar em `.design-sync/`: o conversor preserva o caminho relativo e o layout
  descarta pasta começando por ponto. O glob padrão continua fora (pegava `docs/PROGRESS.md`, que é
  status do projeto), e `docs/design/SUOAC — Identidade Visual Oficial.md` também (é anterior ao
  v3: fala em Inter e só tema claro).
- **Dois trechos do guia ajustados ao publicar** (decisão do usuário, 18/12/2026): saiu a frase de
  que os componentes de `src/shared/ui` não estavam no sistema, e o toast passou a dizer a posição
  do código (topo, centralizado no celular e à direita a partir de 768px) e que o handoff o desenha
  embaixo, no centro, com a mudança pendente de decisão. A referência às logos ficou, porque elas
  seguem no artifact (ver abaixo).
- **Logos:** `logo-mark.png` e `logo-mark-dark.png` estão no artifact como uploads do armazenamento
  de assets (blobs `b73d2937…` e `5558830a…`), registrados em `assetGroups.Logos` e `groups` do
  `project/design-system.json`. O conversor não publica PNG, mas o plano mantém esse registro e o
  `"editing": "code"` do índice atual, sem reenviar os arquivos. Confira em `send/design-system.json`
  do cache antes de cada envio. Se a marca mudar em `public/`, o upload novo é manual.
- **Notas de uso dos tokens:** o `tokens.json` feito à mão tinha um campo `usage` por token. O
  conversor gera `tokens.json` só com nome e valor, sem chave de configuração para notas, então elas
  saíram. Os pares com pouco contraste estão no guia de uso.
- **Prévias escritas** só para os componentes que o redesign já usa: Button, Checkbox, ModalNext,
  TextFieldNext, PasswordFieldNext, PhoneFieldNext, PasswordStrengthMeter, ToastProvider (o
  "Toast"), Skeleton, Spinner, ThemeToggle, ErrorState e LoadingOverlay. Mais Badge, EmptyState e
  Tooltip em versão mínima, porque com o cartão automático saíam em branco e travavam a
  publicação. O resto fica com o cartão simples até uma fatia do redesign redesenhá-lo.

## Rodada de 18/12/2026 (revisão do usuário)

- **Tipos reais das props.** `buildCmd` gera `.d.ts` de `src/shared/ui` em `build/ts` (gitignored) com
  `.design-sync/tsconfig.types.json`; o conversor lê essa pasta. Rode o `buildCmd` antes do driver.
- **Ícones.** `.design-sync/icons.ts` reexporta os 69 ícones Lucide importados em `src/`. Para atualizar,
  regenere a lista a partir dos `import { ... } from "lucide-react"` de `src/**/*.tsx` (sem testes).
  Prévias só usam ícones dessa lista.
- **Tema base.** `app-shell.css` declara `[data-theme="light"]` ao lado de `:root`; sem isso o tema base
  aparece como `legacy_theme_scope_scope` (o `LegacyThemeScope` entra pelo barril `@/shared/theme`).
- **Rótulos das prévias** são os nomes dos exports, em português sem espaço (`ComIcone`): decisão do
  usuário, para os exemplos entrarem no README de cada componente.
- **Prévias mínimas** também para Card, Pagination, InfoCard e Select (cartão automático saía quebrado).
  InfoCard em `cardMode: column`: lado a lado, as duas variantes transbordavam a grade (`[GRID_OVERFLOW]`).
- **Tooltip** com o balão forçado aberto só na prévia (regra `<style>` no topo de `previews/Tooltip.tsx`).
- **Tema escuro conferido** em todas as prévias (aplicar `data-theme="dark"` depois do carregamento; antes
  do parse o atributo se perde). Achado: texto do Tooltip ilegível no escuro, corrigido em
  `tooltip.module.css` com teste de contraste (SUC-98).
- **Select** usa a fonte do sistema: o `select` v1 não herda a fonte. É do componente, não da prévia.

## Avisos conhecidos

- `[FONT_REMOTE]` Geist/Inter/Geist Mono: Geist vem do Google Fonts; Inter é só fallback.

## Riscos na próxima sincronização

- Lista de ícones e `app-shell.css` são cópias manuais: mudam se o app trocar fonte ou ícones.
- Overrides de `cardMode` (column/single) dependem da largura atual das prévias.
