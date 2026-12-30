# SUOAC — Estratégia de Redesign Incremental

**Criado em:** 09/10/2026
**Status:** em execução — Fatias 2 e 3 entregues, com o corte adiado para o fim; Fatia 4 em andamento
**Última atualização:** 29/12/2026
**Proposta de design:** `docs/design_handoff_suoac_redesign/`

Este documento define **como** o redesign do SUOAC será executado sem parar a aplicação atual, que já
está em uso. Não descreve o design em si — isso é o handoff. Descreve o processo: padrão de
migração, uso de feature flags, ordem das fatias, critério de corte do código antigo e as regras que
mudam no `AGENTS.md` durante a transição.

---

## 1. Premissas (decisões já tomadas)

| #   | Decisão                                                                                                                                                                                                                       | Consequência                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | O backend é nosso. Funcionalidades novas (ônibus/poltronas, importação, notificações, busca, autocadastro, recuperação de senha, convite) ganham endpoints próprios.                                                          | Cada fatia tem um par front/API. A flag da fatia só liga quando a API está de pé em staging.                                                                                                          |
| P2  | **Web responsivo, em três larguras.** O SUOAC web funciona em celular (abaixo de 760px), tablet (760px a 1023px) e desktop (1024px em diante). Cada fatia nasce responsiva. Substitui o desktop-first de 09/10/2026 (SUC-83). | A regra desktop-first sai de `.claude/rules/ui-e-design-system.md`. O desenho de celular e tablet vem do handoff; sem desenho, a fatia não é responsiva. Larguras de corte em `--suoac-breakpoint-*`. |
| P3  | **Sem app nativo.** O celular usa a mesma aplicação web, que ganha instalação (PWA) em card próprio (SUC-84).                                                                                                                 | A fase mobile separada deixa de existir. Não bloqueia nenhuma fatia.                                                                                                                                  |
| P4  | Rollout por ambiente: flag ligada em `staging.suoac.com` primeiro; produção liga no fim do redesign, com todas as abas prontas (§4.6).                                                                                        | Sem `identify()` nem targeting por usuário. Override individual em produção via Vercel Toolbar (§4.4).                                                                                                |
| P5  | A primeira fatia é a **tela de Login**.                                                                                                                                                                                       | É a fatia mais isolada do sistema: nenhuma outra tela depende dela, e ela não depende do shell. Serve para exercitar toda a mecânica (flag, tokens, tema escuro, corte) com risco mínimo.             |

> P4 não é só preferência: na tela de login **não existe usuário identificado**, então targeting por
> usuário é tecnicamente impossível ali.
>
> A redação original desta premissa previa conferir cada fatia em produção, antes dos demais
> usuários, usando o override de sessão do Vercel Toolbar. **Isso foi abandonado em 09/10/2026**: a
> CSP do projeto (`default-src 'self'`) bloqueia `vercel.live`, e abrir a política por conveniência
> de QA custa mais do que vale. Decisão do coordenador: validar em staging basta — o sistema tem
> poucos usuários e staging tem dados representativos. Ver SUC-19.
>
> As larguras de P2 são as das telas de acesso. O painel, a partir da Fatia 2, só entra no desktop
> em 1280px (§5.1).

---

## 2. O padrão: Strangler Fig com fachada fina

O padrão de referência é o **Strangler Fig**: o sistema novo cresce ao lado do antigo, com uma
camada de roteamento (a _fachada_) decidindo qual implementação atende cada requisição; quando a
nova prova que funciona, a antiga é removida. O ciclo tem três verbos — **transformar** (construir a
nova fatia em paralelo), **coexistir** (as duas rodam atrás da fachada, com tráfego reversível) e
**eliminar** (apagar a antiga).

No SUOAC a fachada já existe e não precisa ser inventada: **os arquivos de rota em `/app`**. O
`AGENTS.md` já manda que eles sejam finos — "conectar rotas/layouts do Next a pages/providers FSD".
Um arquivo de rota que escolhe entre dois slices FSD é exatamente a fachada do Strangler Fig, no
ponto mais barato possível de inserir e de remover.

> **Histórico.** O exemplo abaixo é a fachada da Fatia 1, que existiu até o corte (SUC-34,
> 26/10/2026): `src/pages/login-next` foi renomeado para `src/pages/login`, o slice antigo, a flag
> `REDESIGN_LOGIN` e a contenção de tema do ramo antigo foram removidos, e `app/(auth)/login/page.tsx`
> voltou a exportar o slice direto. As fatias seguintes seguem o mesmo ciclo.

```tsx
// app/(auth)/login/page.tsx — a fachada (enquanto a Fatia 1 coexistia)
import { redesignLoginFlag } from "@/shared/feature-flags";
import { LoginPage } from "@/pages/login";
import { LoginPage as LoginPageNext } from "@/pages/login-next";
import { LegacyThemeScope } from "@/shared/theme";

export default async function Page() {
  if (await redesignLoginFlag()) {
    return <LoginPageNext />;
  }

  return (
    <LegacyThemeScope>
      <LoginPage />
    </LegacyThemeScope>
  );
}
```

A contenção de tema (§3.3) entra aqui, no ramo antigo — não no layout do grupo de rotas, que envolve
as duas versões e travaria no claro também a tela nova. É o que obriga a fachada a ser um `if` com
retorno antecipado em vez de um ternário: o ramo antigo carrega um wrapper que o novo não tem.

Isso combina dois padrões clássicos de propósito diferente, e vale saber qual é qual:

- **Branch by Abstraction** é a técnica de desenvolvimento: uma camada de abstração aponta para a
  implementação antiga enquanto a nova é construída em paralelo na mesma branch da trunk. Aqui a
  abstração é o arquivo de rota.
- **Feature Toggle** é o mecanismo de decisão em tempo de execução: qual implementação a abstração
  serve, agora, neste ambiente, para este usuário.

A diferença prática: a abstração permite **construir** sem branch longa; a flag permite **reverter**
sem deploy. Precisamos das duas.

### 2.1 Por que não `/v2` nas URLs

Rotas paralelas (`/login` e `/v2/login`) parecem mais simples, mas quebram o reverso: links, cookies
de sessão, `redirectTo` do route guard e qualquer coisa que o usuário tenha salvo apontam para a URL
antiga. E o corte final vira uma migração de URLs, não um `rm -rf`. **As URLs ficam estáveis**; o que
muda é o que é renderizado nelas.

### 2.2 Quando usar rewrite no `proxy.ts` em vez da fachada

A fachada na rota coloca os dois slices no mesmo bundle de rota. Para o login isso é irrelevante
(duas telas pequenas). Se em alguma fatia pesada o custo de bundle importar, a alternativa é o
padrão **precompute** do Flags SDK: o proxy avalia as flags, gera um código criptografado e faz
`NextResponse.rewrite()` para uma rota parametrizada, mantendo a página estática e cacheável.

Para o SUOAC, que é um app autenticado e renderizado sob demanda, isso é otimização prematura.
**Default: fachada na rota.** Mudamos de mecanismo só se uma fatia provar que precisa — e a troca
não afeta as outras fatias, porque a decisão está isolada no arquivo de rota.

---

## 3. Coexistência no código FSD

### 3.1 Slices paralelos com sufixo `-next`

O slice novo nasce ao lado do antigo, com o mesmo nome e sufixo `-next`:

```text
src/pages/login/          # atual, intocado
src/pages/login-next/     # redesign
```

Razões:

- **Apagar é trivial.** No corte (na Fatia 1, SUC-34, o `login-next` virou `login` e o antigo foi apagado): `rm -rf src/pages/login && mv src/pages/login-next src/pages/login`,
  mais um ajuste de import na rota. Nada de desentrelaçar código novo de código velho.
- **Não polui o slice antigo.** Misturar as duas versões dentro de `src/pages/login/ui/` faria cada
  arquivo carregar a pergunta "isso é do novo ou do velho?" até o fim do redesign.
- **A regra de dependência do FSD continua valendo** sem exceção: `login-next` é um slice de `pages`
  como qualquer outro, e `eslint-plugin-boundaries` + Steiger seguem cobrindo.

Regra dura: **`login-next` nunca importa de `login`, e vice-versa.** Cross-import entre slices da
mesma camada já é proibido pelo `AGENTS.md`; aqui a proibição tem um motivo extra — qualquer
dependência entre os dois impede o corte limpo.

Se algo do slice antigo for genuinamente reaproveitável (um schema Zod, um mapper de DTO), ele é
**copiado** para o slice novo ou **promovido** para a camada de baixo (`entities`/`shared`) antes de
ser usado pelos dois. Copiar duplicação temporária com data de morte conhecida é mais barato que
criar um acoplamento que vai precisar ser desfeito.

### 3.2 Componentes de `shared/ui`

Os primitivos novos (inputs 50px com ícone, botões 54px, modais 18–22px de raio, chips) **não
substituem** os atuais no lugar. Duas opções, decididas caso a caso:

1. **Estender o componente existente** quando a mudança for aditiva e o visual antigo continuar
   intacto — nova `variant`, novo `size`. Preferida: evita duplicar lógica de acessibilidade.
2. **Criar o par `-next`** (`shared/ui/text-field-next`) quando a estrutura de DOM ou o
   comportamento mudarem a ponto de o componente antigo virar refém do novo.

A pergunta que decide: _mexer nisso pode quebrar uma tela que ainda não foi redesenhada?_ Se sim,
par `-next`. Lembrando que `shared/ui` não tem barrel na raiz — o import aponta para o subdiretório,
então os dois convivem sem ambiguidade.

### 3.3 Tema escuro sem contaminar o legado

Este é o ponto transversal mais perigoso do redesign. Hoje o tema escuro está **deliberadamente
desligado**: `app/globals.css` força `color-scheme: light` inclusive dentro de
`@media (prefers-color-scheme: dark)`. O redesign exige tema escuro completo e um toggle no shell.

O risco: tokens são globais. Ligar `[data-theme="dark"]` no `<html>` repinta **todas** as telas,
inclusive as que ainda não foram redesenhadas — que não têm contraste testado em dark e vão parecer
quebradas.

Estratégia, em três camadas:

1. **Tokens dark são aditivos.** Declarados apenas sob `html[data-theme="dark"]`, reaproveitando os
   nomes `--suoac-*` já existentes e acrescentando os que o handoff pede (`--suoac-color-navy`,
   `--suoac-color-border-2`, `--suoac-color-glass`). Nenhum valor do tema claro muda. Telas antigas
   continuam idênticas enquanto o atributo não existir.
2. **Escopo de contenção no legado.** Enquanto houver tela v1 acessível, cada fachada que ainda
   serve o slice antigo embrulha o conteúdo em um wrapper que **redeclara os tokens claros**
   (`LegacyThemeScope`, em `src/shared/theme/legacy-theme-scope/`). Assim, mesmo com o usuário em dark no shell novo, uma
   tela antiga se renderiza em claro — feio? Um pouco. Quebrado e ilegível? Não. Esse arquivo nasce
   com data de morte: é deletado junto com o último slice v1.
3. **Persistência por cookie, não `localStorage`.** O tema é lido no Server Component raiz e o
   atributo vai no `<html>` antes da resposta sair, o que elimina o flash de tema errado. Trocar
   para `localStorage` reintroduz o flash porque o valor só existe depois da hidratação. O
   `theme-tokens.ts` ganha o espelho dos valores dark, mantendo a fonte de verdade dupla já adotada
   no projeto.

> Nota de CSP: o `proxy.ts` gera CSP com nonce por requisição. Se a solução de tema precisar de um
> script inline (não deve precisar, já que o cookie é lido no servidor), ele terá de carregar o nonce
> — não relaxe a CSP por causa do tema.

---

## 4. Disciplina de feature flags

A infraestrutura já existe e não muda: `flags/next` + `vercelAdapter()`, declaração em
`src/shared/feature-flags/feature-flags.ts` via o helper `booleanFlag`, avaliação server-side e
repasse por props aos Client Components.

### 4.1 Uma flag por fatia, não uma flag por redesign

Uma flag única para o redesign inteiro só pode ser ligada quando tudo estiver pronto — ou seja,
devolve o big bang que estamos tentando evitar, e concentra o risco em um único dia. Uma flag por
fatia dá o que a literatura chama de _per-slice cutover_: liga um domínio, observa, reverte só
aquele domínio sem tocar nos outros.

Nomenclatura: prefixo `REDESIGN_` + nome da fatia.

```text
REDESIGN_LOGIN            Fatia 1 — login, recuperação, convite, autocadastro (removida em SUC-34)
REDESIGN_APP_SHELL        Fatia 2 — faixa do evento, abas, seletor, avatar
REDESIGN_OVERVIEW         Fatia 3 — visão geral e ocupação dos ônibus (removida em SUC-155)
REDESIGN_FINANCIAL        Fatia 5
REDESIGN_CONGREGATIONS    Fatia 6
REDESIGN_BUSES            Fatia 7
REDESIGN_EXPORTS          Fatia 8
```

A Fatia 4 não tem flag própria: `REDESIGN_APP_SHELL` escolhe a tela (§4.6 e §5.3).

O prefixo separa, numa olhada na lista, o que é temporário do que é permanente — `SHOW_PENDING_MENU_ITEMS`,
a flag que já existe, é de outra natureza e fica fora desse grupo.

### 4.2 Toda flag nasce com atestado de óbito

Flags de release são as de vida mais curta por definição: devem morrer no momento em que a
funcionalidade está totalmente lançada. O hábito mais eficaz contra dívida de flag é **abrir a issue
de remoção antes de mergear o código que a introduz**.

Regra para este redesign:

- O PR que **cria** a flag também cria a issue "remover `REDESIGN_X`", com dono e data-alvo.
- O comentário JSDoc da flag registra a fatia, a data de criação e o critério de remoção.
- Nenhuma fatia nova começa com mais de **duas** flags de redesign ligadas em produção sem corte
  pendente. Se acumular três, a prioridade passa a ser cortar, não construir.

### 4.3 O que a flag controla (e o que não controla)

A flag decide **qual UI é renderizada**. Ela não deve espalhar `if (flag)` pelo código de domínio.
Se uma mutation precisa se comportar diferente nas duas versões, isso é sinal de que a lógica devia
estar em `entities`/`features` compartilhado, não duplicada atrás de um toggle. O ponto de decisão
ideal por fatia é **um só**: o arquivo de rota.

### 4.4 Onde cada fatia é validada

Em **staging**, e só ali. A flag é ligada em `staging.suoac.com`, a fatia é exercitada, e só então a
flag é ligada em produção — para todos de uma vez, com o kill switch disponível.

Não existe override por sessão. O mecanismo natural seria o Flags Explorer do Vercel Toolbar, que
sobrescreve flags num cookie criptografado afetando só quem o aplicou; ele é carregado de
`vercel.live` e a CSP do projeto (`default-src 'self'`) o bloqueia. Liberar esse domínio na CSP —
ainda que apenas fora de produção — foi avaliado e **recusado** em 09/10/2026: o ganho não paga nem
o trabalho nem a exceção na política de segurança, dado que staging cobre a necessidade real.

Consequência prática: **staging precisa ter dados representativos**. Se em algum momento staging
deixar de refletir a realidade — um evento com muitos passageiros, congregações de verdade —, essa
premissa deixa de se sustentar e o assunto volta à mesa.

### 4.5 Kill switch

Enquanto a flag existe, ela é também o kill switch da fatia: deu problema em produção, desliga e o
usuário volta à tela antiga em segundos, sem deploy. **Esse é o motivo pelo qual o código antigo não
pode ser apagado no mesmo PR que liga a flag** — ver §6.

### 4.6 Produção só no fim do redesign (22/12/2026, SUC-114)

O shell novo com telas v1 dentro não ficou satisfatório, e o usuário decidiu não levar essa mistura
para produção. `REDESIGN_APP_SHELL` e as flags das abas só ligam em produção quando todas as abas
estiverem prontas. Até lá, cada fatia é validada em staging. O login ficou fora disso: já foi ligado
e cortado.

O que muda nas regras acima:

- **Flag de aba depende do shell.** A tela nova de uma aba só aparece com `REDESIGN_APP_SHELL` e a
  flag da aba ligadas. Sem o shell, vale a tela atual, seja qual for o valor da flag da aba.
- **O kill switch tem dois níveis.** Desligar a flag da aba devolve só aquela aba à tela antiga;
  desligar a do shell devolve o sistema inteiro.
- **Exceção: a Visão geral não tem mais flag própria** (29/12/2026, SUC-155). `REDESIGN_APP_SHELL`
  já a segura fora de produção, então a segunda flag só multiplicava combinações. A tela antiga
  continua para o shell antigo e é apagada no SUC-114, quando `dashboard-next` vira `dashboard`. O
  custo é não poder devolver só o Início à tela antiga.
- **A aba Passageiros também não tem flag própria** (29/12/2026, SUC-157), pelo mesmo motivo e com o
  mesmo custo. Como a flag do shell já está ligada em staging, a tela nova aparece lá assim que é
  ligada na rota (SUC-168). Por isso esse é o último card da fatia, depois da API e de todas as telas.
- **O teto de duas flags (§4.2) não impede começar as fatias 3 a 9**, porque nenhuma delas está
  ligada em produção. Na ativação final ele é ultrapassado de propósito, uma única vez. Depois dela,
  a prioridade é cortar: nenhum trabalho novo de redesign começa antes dos cortes.

---

## 5. Ordem das fatias

A ordem segue três critérios: isolamento (quanto menos coisa depende da fatia, melhor para começar),
dependência de API nova, e valor entregue.

| #   | Fatia                        | Depende de     | API nova | Observação                                                                                                                                 |
| --- | ---------------------------- | -------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 0   | **Fundação**                 | —              | não      | Tokens dark, escopo de contenção do legado, primitivos novos, `ThemeProvider` por cookie. Sem flag: é aditivo e invisível até alguém usar. |
| 1   | **Login**                    | Fundação       | sim      | Recuperação de senha, aceite de convite e autocadastro de circuito **não existem hoje** (§7). O login em si usa a API atual.               |
| 2   | **Shell do evento**          | Fundação       | parcial  | Faixa fixa, seletor de evento, abas, avatar, encerrar inscrições. Substitui `widgets/app-shell`. Pré-requisito de todas as abas.           |
| 3   | **Visão geral**              | Shell          | sim      | Ocupação por poltrona é a maior dependência de backend do projeto. Inclui adicionar ônibus (§5.2).                                         |
| 4   | **Passageiros + importação** | Shell          | sim      | Importação de planilha com classificação por RG (§5.3).                                                                                    |
| 5   | **Financeiro**               | Shell          | pouca    | Mais próximo do que já existe; bom candidato a adiantar se a API de ônibus atrasar.                                                        |
| 6   | **Congregações**             | Shell          | sim      | Código de congregação e coordenador/assistente com convite.                                                                                |
| 7   | **Ônibus**                   | Shell, Fatia 3 | sim      | Aba Ônibus, detalhe e edição, e exclusão com realocação e renumeração. Adicionar foi para a Fatia 3.                                       |
| 8   | **Listas e exportações**     | Shell, Fatia 7 | parcial  | Já existe export de inscritos; muda formato e seleção de colunas.                                                                          |
| 9   | **Busca ⌘K e notificações**  | Shell          | sim      | Transversal; depois das abas existirem para serem alvo da busca.                                                                           |
| 10  | **Corte final do legado**    | todas          | —        | Remoção do legado e limpeza de flags e do escopo de contenção. O celular não é mais desta fatia: cada fatia nasce responsiva (P2).         |

Nota sobre a Fatia 2: o shell é o maior ponto de "tudo ou nada" do redesign, porque a navegação
muda de rotas com sidebar para abas dentro de um evento. Enquanto `REDESIGN_APP_SHELL` estiver
ligada e as abas ainda forem telas v1, cada aba renderiza a tela antiga dentro do shell novo, com o
escopo de contenção de tema (§3.3). É intencionalmente feio por um período — e é o preço de não
fazer big bang.

### 5.1 Decisões da Fatia 2 (28/10/2026, SUC-6)

O handoff do painel entrou no repositório em 28/10/2026 (SUC-103) e trouxe **duas navegações**, não
uma:

- **Celular e tablet** seguem o `SUOAC Dashboard Mobile.dc.html`: topo navy, barra inferior com o
  botão "+" (no tablet, uma pílula flutuante) e a tela "Mais" (SUC-110).
- **Desktop** segue o `SUOAC Dashboard v3.dc.html`: faixa do evento, resumo e abas (SUC-106 a
  SUC-109). O dock de ações rápidas, que o `v3` não desenha e o SUC-109 trouxe da exploração antiga,
  saiu em 27/11/2026 por decisão do usuário (SUC-115): fixo no rodapé, cobria o fim das páginas, e
  as ações dele já estão no resumo e nas abas.

Decisões do usuário, registradas no épico:

| Decisão                                                                                                                                              | Motivo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| O desktop do painel começa em **1280px** (`--suoac-breakpoint-panel-desktop`); abaixo disso vale o layout de tablet. O acesso segue em 1024px.       | O README do handoff dizia 1100px, mas o `v3` aplica `min-width: 1280px`: cortar antes criaria rolagem horizontal entre 1100 e 1279px. O layout de tablet foi feito para toque e vai até 1180px.                                                                                                                                                                                                                                                                                                                                                                          |
| O tablet usa o layout do celular, não o do desktop.                                                                                                  | É o desenho do handoff (seção 10 do README, objeto `T`). O `v3` responsivo, que o README chama de alternativa legada para tablet, não é usado.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| O evento selecionado fica num **cookie lido no servidor**, como o tema (§3.3).                                                                       | As URLs não mudam, e o servidor lê o cookie, o que não faria com `searchParams`. Quem lê é a Server Action que resolve o evento, não o layout: a API autenticada não é chamada durante a renderização (ver a arquitetura FSD, §7.2). A escolha vale por 12 horas e é do usuário que a fez: na visita do dia seguinte, ou com outro usuário no mesmo navegador, a regra do evento padrão volta a decidir. Prazo explícito porque navegadores que restauram a sessão guardam cookie de sessão indefinidamente. Custo aceito: duas abas do navegador compartilham o evento. |
| A **regra do evento padrão** fica no backend (`GET /circuits/:circuitId/events/current`, SUC-120); o front guarda só a escolha do usuário (SUC-104). | É regra de domínio: status, datas e visibilidade por papel. "Encerrado que ainda não terminou" usa a mesma condição do cron que finaliza os eventos, e o resultado é o mesmo para qualquer cliente.                                                                                                                                                                                                                                                                                                                                                                      |
| As **telas v1 dentro do shell novo seguem o evento selecionado** (Dashboard e Financeiro). Decidido em 29/10/2026.                                   | Sem isso, a faixa mostraria um evento e a aba, outro. No shell antigo, nada muda: as telas só seguem a seleção quando o shell novo monta o provider. A distinção entre os dois shells fica num lugar só, `useWorkingEvent` (`features/select-event`), e sai junto com o shell antigo no corte.                                                                                                                                                                                                                                                                           |
| A aba **Pagamentos** existe nas três larguras para os papéis da congregação.                                                                         | Esses papéis já veem o financeiro hoje, e o critério de corte (§6) exige paridade funcional. O desenho do desktop ainda não tem a aba (SUC-97).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| As **devoluções** de evento cancelado são da Fatia 5 (SUC-100), não do shell.                                                                        | Registrar devolução é trabalho financeiro; o shell só mostra o estado de evento cancelado (SUC-111).                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Fonte do desenho.** Vale o `v3` para o desktop e o `Dashboard Mobile` para celular e tablet. O
`SUOAC Dashboard.dc.html` é a antiga exploração da navegação e fica no handoff só como histórico. A
exportação de 28/10/2026 ainda o chamava de fonte do painel e cortava o desktop em 1100px; a de
29/10/2026 (SUC-103) corrigiu as duas coisas na origem, já que os `.dc.html` não são editados aqui
(`.claude/rules/redesign.md`).

**Faltas de desenho são impeditivo.** O que o handoff não desenha não é improvisado: cada falta virou
card e bloqueia os cards que dependem dela.

- Tela "Meu perfil" (SUC-96): bloqueia a faixa do desktop (SUC-106) e a navegação do celular (SUC-110).
- Aba Pagamentos dos papéis da congregação no desktop (SUC-97): bloqueia o painel desses papéis
  (SUC-113).
- Escolha das congregações que participam do evento (SUC-98): bloqueia o formulário de evento
  (SUC-112) e a API correspondente (SUC-102).

**API nova da fatia:** duplicar evento como rascunho (SUC-99), tipo de evento "Outro" (SUC-101) e
escolha das congregações do evento (SUC-102). Encerrar inscrições e finalizar a lista da congregação
usam endpoints que já existem.

**Decisões pendentes**, registradas nos cards e a cargo do usuário:

- SUC-108: o que as abas Ônibus e Listas mostram até as Fatias 7 e 8.
- SUC-99: o que acontece com datas e prazos ao duplicar um evento.
- SUC-100: como as devoluções são registradas, e por quem.

### 5.2 Decisões da Fatia 3 (23/12/2026, SUC-7)

O handoff cobre a Visão geral nas três larguras: `SUOAC Dashboard v3.dc.html` no desktop e a tela
Início do `SUOAC Dashboard Mobile.dc.html` no celular e no tablet. Os estados que faltam estão no
SUC-143.

| Decisão                                                                                                     | Motivo                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Poltrona individual** por passageiro e dia, sem cotas por congregação.                                    | Os requisitos previam cotas e controle numérico. O redesign mostra quem está em cada poltrona, e as Fatias 4, 7 e 8 usam o mesmo dado. |
| **"Adicionar ônibus" entra nesta fatia**, vindo da Fatia 7.                                                 | Sem ônibus cadastrado, a ocupação ficaria sempre vazia.                                                                                |
| As **poltronas são alocadas pelo sistema**.                                                                 | A regra está nos requisitos do backend (`SUOAC_REQUISITOS_v2.md`, seção 2.7.5) e não se repete aqui.                                   |
| **Inscrição sem vaga é aceita**, e o passageiro fica sem poltrona.                                          | Impedir a inscrição travaria as congregações enquanto o circuito contrata mais ônibus. O painel alerta.                                |
| **Rastreamento em "Em breve"**, sem o modal "Quem compartilha a localização?".                              | Não existe envio de localização. Escolher o responsável agora prometeria algo que não funciona.                                        |
| **"Enviar lembrete" e "Exportar" em "Em breve"**.                                                           | São das Fatias 9 (SUC-13) e 8 (SUC-12).                                                                                                |
| **`REDESIGN_OVERVIEW` só tem efeito com o shell novo ligado.** Removida no SUC-155: vale a do shell (§4.6). | A Visão geral nova depende da faixa, do resumo e das abas do shell (§4.6).                                                             |

A fatia também traz a **Visão geral dos papéis da congregação** (SUC-152), que o SUC-113 deixou para
cá, e a **troca de poltrona** (SUC-150).

**API nova da fatia:** cadastro de ônibus (SUC-144), alocação de poltronas (SUC-145), ocupação e
passageiros por ônibus (SUC-146), ranking e pendências (SUC-147), troca de poltrona (SUC-150) e
lugares livres para a congregação (SUC-152).

### 5.3 Decisões da Fatia 4 (29/12/2026, SUC-8)

A comparação entre o épico, o handoff e a API resultou nestas decisões do usuário. Algumas contrariam
o protótipo; nesses casos, vale o que está aqui.

| Decisão                                                                                                                             | Motivo                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Sem flag própria:** `REDESIGN_APP_SHELL` escolhe a tela, como na Visão geral.                                                     | A flag do shell já segura a tela fora de produção, e uma segunda só multiplicaria combinações. O custo é não poder devolver só esta aba à tela antiga (§4.6).      |
| **Importar sem lugares suficientes é permitido.** A tela avisa e aceita, e quem não couber fica sem poltrona. O protótipo bloqueia. | É a regra da inscrição individual desde a Fatia 3 (§5.2). Bloquear travaria as congregações enquanto o circuito contrata mais ônibus.                              |
| **Em lote, só "Registrar pagamento"**, quitando o saldo de cada um.                                                                 | "Mover de ônibus" depende da aba Ônibus, na Fatia 7 (SUC-11), e "Exportar" é da Fatia 8 (SUC-12).                                                                  |
| **Inscrição com pagamento não pode ser removida** antes de os pagamentos serem removidos.                                           | Hoje a API apaga os pagamentos junto, sem aviso, e o valor recebido desaparece do financeiro. Muda no SUC-164.                                                     |
| **Isenção, telefone e observações continuam** no cadastro. O protótipo não os mostra.                                               | São usados hoje, e o critério de corte (§6) exige paridade funcional. O desenho deles está no SUC-158.                                                             |
| **A isenção pode mudar depois da inscrição**, com motivo obrigatório e só para quem não tem pagamento.                              | Hoje ela só é aceita na criação. Corrigir um engano exigia remover e inscrever de novo, com perda da poltrona. Muda no SUC-164.                                    |
| **Tirar um dia é recusado** quando o valor já pago passa do novo total.                                                             | Hoje a API aceita, e o crédito só aparece no log. Remover antes um pagamento mantém o financeiro igual ao que foi recebido. Muda no SUC-164.                       |
| **A planilha é lida no navegador**, em `.xlsx` ou `.csv`, e só nome e RG vão para a API.                                            | O arquivo pode ter outros dados pessoais, que o sistema não precisa receber. O `.xls` antigo fica de fora: é outro formato, e dá para salvar de novo como `.xlsx`. |

O valor por dia é o do evento (`ticketPrice`), e não os R$ 40 fixos do protótipo.

**Base de passageiros** (SUC-158). A aba tem duas visões, trocadas por um seletor ao lado do título: "Neste
evento", com os inscritos, e "Cadastro geral", com todas as pessoas já cadastradas. A faixa do evento
não muda entre elas. Sem evento ativo, o cadastro abre pelo menu da conta e pela tela Mais.

- **Corrigir:** nome, RG e telefone. A congregação não é editável, e a pessoa só entra no cadastro ao
  ser inscrita.
- **Juntar:** quando o RG corrigido já é de outro cadastro da mesma congregação, a tela pergunta se é a
  mesma pessoa. Inscrições, pagamentos e poltronas passam para o cadastro certo. Arquivar o errado,
  que era a proposta inicial, falharia para quem já pagou no evento aberto. Se os dois estiverem no mesmo
  evento, é preciso remover uma inscrição antes; em evento já encerrado ou cancelado, os pagamentos
  são somados.
- **Excluir:** apaga quem nunca foi inscrito. Quem só tem eventos encerrados ou cancelados sai do
  cadastro e das buscas, o histórico fica, e uma nova inscrição com o mesmo RG traz o cadastro de
  volta. Quando a rotina de retenção apagar o último evento, o cadastro excluído vai junto. Quem está
  em evento que ainda não terminou não pode ser excluído.

A API é o SUC-169 e a tela, o SUC-170. A fatia não termina sem eles. O desenho está na seção 18 do
README do handoff.

**API nova da fatia:** permissão por congregação nas rotas de passageiros (SUC-159, entregue), busca
por RG, ordenação e totais na lista (SUC-160), cadastros anteriores (SUC-161), importação (SUC-162),
regras de edição e remoção da inscrição (SUC-164) e cadastro geral (SUC-169). As regras da importação
e da remoção estão nos requisitos do backend (`SUOAC_REQUISITOS_v2.md`, seções 2.3.5 e 2.3.6) e não se
repetem aqui.

**Decisões pendentes**, a cargo do usuário no início de cada card:

- SUC-161: o que fazer com o cadastro de quem mudou de congregação.
- SUC-166: biblioteca que lê a planilha.
- SUC-167: pagamento em lote com resultado parcial e sem data, como no desenho, ou tudo ou nada e com
  data, como o card propõe.

---

## 6. Critério de corte (quando o antigo morre)

As fatias 2 a 9 ligam em produção juntas (§4.6), então os cortes delas acontecem no fim do redesign,
cada um no seu PR.

Uma fatia só é cortada quando todas as condições abaixo são verdadeiras:

- [ ] Flag ligada em **produção** há pelo menos um ciclo de uso real da funcionalidade (para o
      login: um dia útil; para telas de evento: um evento com inscrições abertas).
- [ ] Nenhum rollback acionado no período.
- [ ] Paridade funcional verificada contra a lista de comportamentos da tela antiga — não "parece
      pronto", mas uma lista explícita conferida.
- [ ] Testes unitários do slice novo cobrindo o que os do antigo cobriam (os testes antigos somem
      junto com o slice; o que eles protegiam precisa estar protegido no novo).
- [ ] Nenhum import remanescente apontando para o slice antigo (`grep` antes do `rm`).

O corte é **um PR próprio**, separado do PR que liga a flag, e faz exatamente quatro coisas:

1. `rm -rf` do slice antigo;
2. `mv` do slice `-next` para o nome definitivo;
3. remoção da flag e da fachada (o arquivo de rota volta a ter uma linha: `export { default } from "@/pages/login"`);
4. fechamento da issue de remoção.

Um PR que só apaga é um PR que se revisa em dois minutos e se reverte em um comando. Misturar o
corte com funcionalidade nova é o que faz esse passo ser adiado para sempre.

---

## 7. Dependências de backend

O redesign assume capacidades que a API atual (`src/shared/api/http-client/endpoints.ts`) não tem.
Levantamento por fatia — o desenho fino de cada contrato fica para o início da fatia correspondente,
mas a existência da dependência já é conhecida agora:

**Fatia 1 — Login** (único detalhado aqui, por ser a próxima)

| Necessidade              | Hoje                                                             | Falta                                        |
| ------------------------ | ---------------------------------------------------------------- | -------------------------------------------- |
| Entrar                   | `POST /auth/login`                                               | —                                            |
| Esqueci a senha          | `password-reset-requests` / `-verifications` / `password-resets` | — (SUC-35)                                   |
| Aceite de convite        | `entities/invitation` existe vazio                               | validar token do convite e concluir cadastro |
| Autocadastro de circuito | `POST /auth/circuit-signups` + `/confirmations`                  | — (SUC-37)                                   |
| Confirmação de e-mail    | código de 6 dígitos, dentro do autocadastro                      | — (SUC-37)                                   |
| "Manter conectado"       | sessão por cookie HttpOnly                                       | duração de sessão estendida                  |

O autocadastro é a peça mais pesada: cria usuário, circuito e N congregações de uma vez, com a
primeira congregação obrigatoriamente a do próprio coordenador.

**Decisão tomada em 20/10/2026 (SUC-37): rascunho no servidor com consolidação atômica.** Não é o
endpoint transacional único que esta seção recomendava, nem a sequência com estado intermediário que
ela descartava — é uma terceira forma, e o que a forçou foi a confirmação de e-mail por código. Em
uma chamada só, ou o circuito nasce antes de alguém provar que o e-mail é seu, ocupando um código de
circuito que ninguém confirmou, ou o payload inteiro — senha inclusa — volta pelo cliente na segunda
chamada.

Como ficou: `POST /auth/circuit-signups` valida tudo e grava **uma linha** de rascunho, com a senha
já em Argon2 e o hash do código; `POST /auth/circuit-signups/confirmations` recebe e-mail e código e
consolida circuito, congregações e coordenador numa transação, devolvendo sessão autenticada.

O que isso define para a UI, que era a pergunta desta seção: **as três etapas não enviam nada.** O
payload vai inteiro ao concluir a etapa 3. Abandonar antes disso não deixa rastro no servidor;
abandonar na confirmação deixa um rascunho que expira em 30 minutos e é purgado, sem reservar
código nenhum. Recarregar a página no meio perde o preenchimento — não há rascunho para retomar, e o
comportamento definido é avisar antes de sair e voltar à etapa 1.

**Etapa 1 (SUC-29):** a validação do formulário ocorre durante a digitação; o avanço continua
validando somente a etapa atual. O medidor compartilhado exibe as quatro barras e os requisitos
cumpridos/pendentes. A máscara de telefone mantém o cursor pela posição dos dígitos e permite
excluir através dos separadores com Backspace/Delete; o valor permanece no React Hook Form.

**Etapa 2 (SUC-30):** Circuito e UF são convertidos em maiúsculas no valor real do campo, preservando
cursor e seleção durante a edição. O identificador continua livre de máscara rígida (aceita `SP-019 A`),
com o teto transitório de 20 caracteres do contrato. Cidade e UF têm validação inline; o privilégio
fixo é informativo e o checkbox nasce desmarcado, com erro acessível quando falta aceite. Os links de
consulta abrem em outra aba para preservar o preenchimento. `/privacidade` tem conteúdo provisório
(SUC-45); `/termos` é destino futuro, com publicação pendente no SUC-63 antes da liberação do autocadastro.

**Etapa 3 (SUC-31):** lista de congregações com `useFieldArray`; a primeira linha é a do coordenador,
obrigatória e não removível, e a chave de cada linha é o `id` do array (remover do meio não embaralha
valores). Linhas adicionais em branco saem do formulário antes da validação final
(`dropBlankCongregations`), para o `N` de `congregations.N.code` da API apontar a linha da tela.
"Adicionar as outras depois" descarta as linhas adicionais e conclui só com a do coordenador. O teto
na tela é de 40 linhas.

O envio (`submitCircuitSignupAction`) acontece ao concluir a etapa 3. `POST /auth/circuit-signups`
responde `202` sem corpo, por isso a Server Action usa `httpClientRaw` e `anonymous`. Os conflitos
voltam em `fields` (`409`) ou `field` (`422`); cada um vira erro no campo, e o fluxo volta à etapa do
primeiro. Caminho que não é de campo (por exemplo `congregations` sem índice, devolvido só na
consolidação) vai para o aviso geral.

**Confirmação de e-mail por código (SUC-32):** o sucesso da etapa 3 avança dentro do próprio
`SignupFlow` para a etapa de confirmação (`SignupStepConfirmation`), mantendo o formulário de três
etapas montado em memória para que "Corrigir e-mail" volte à etapa 1 sem perder o preenchimento e
"Reenviar código" reenvie o mesmo payload a `POST /auth/circuit-signups` após o cooldown de 60s. O
grupo de 6 dígitos usa 6 `<input>` reais dentro de `<fieldset>`/`<legend>`, com avanço automático,
recuo com `Backspace`, navegação por setas e auto-submissão ao colar os 6 dígitos. A confirmação
(`confirmCircuitSignupAction`, `POST /auth/circuit-signups/confirmations`) abre a sessão via
`createSession` no `201`, diferencia `400` (código inválido) de `410` (código expirado, liberando o
reenvio imediato) e devolve conflito tardio de consolidação (`409` com `field`) à etapa do campo.

**Tela de sucesso e entrada no painel (SUC-33):** confirmada a consolidação (`201`), o `SignupFlow`
entra na fase final (`SignupStepSuccess`), exibindo o resumo normalizado do cadastro (`buildSignupSummary`:
coordenador, circuito com cidade/UF, congregação própria com código, total de congregações cadastradas
e próximo passo), ocultando o botão superior de voltar e desativando o aviso `beforeunload`. O botão
"Ir para o painel" navega para `/dashboard` já autenticado.

Uma consequência que o desenho não previa: o erro de **circuito já em uso** só aparece ao concluir a
etapa 3, porque a unicidade é do servidor. O identificador exibido como Circuito (ex.: `SP-17`) ocupa
`circuit.name`; não existe um código e um nome descritivo separados. A resposta `409` traz o campo em
`field` (`coordinator.email`, `circuit.name`, `congregations.N.code`), e a tela precisa saber voltar
para a etapa que contém aquele campo.

**Fatia 3 — Visão geral:** ônibus e poltronas, com um modelo de dados novo. A lista por card está na
§5.2.

**Fatia 4 — Passageiros e importação:** acréscimos na lista, cadastros anteriores e importação com
classificação por RG. A lista por card está na §5.3.

**Demais fatias:** notificações, busca global, código de congregação, coordenador/assistente por
congregação.

Regra de sequenciamento: **a flag de uma fatia não liga em staging antes da API dela estar em
staging.** Numa fatia sem flag própria, a regra vale para o card que liga a tela na rota. Construir a
tela contra mock é aceitável como exploração; dar a fatia por pronta com mock não é.

---

## 8. Rede de segurança

O que já temos e continua valendo: `yarn run check` (typecheck, lint, Steiger, Vitest, Prettier) e
teste unitário co-localizado obrigatório para todo artefato novo.

O que o redesign acrescenta como risco: **regressão visual e de comportamento em telas que ninguém
está olhando**, porque a atenção está na fatia da vez. Teste unitário não pega isso.

**Decisão tomada em 09/10/2026: Playwright é obrigatório** (card SUC-40,
`.claude/rules/testes-e2e.md`). A opção 1 abaixo fica como registro do que foi avaliado.

Três opções, em ordem de custo:

1. **Checklist manual por fatia** (custo zero, confiabilidade baixa): antes de ligar a flag, abrir
   as telas vizinhas nos dois temas e conferir. Funciona para as primeiras fatias.
2. **Playwright com `toHaveScreenshot()`** (custo médio): baselines commitadas, diff visual no CI.
   É a rede de segurança padrão para migração de UI, exatamente porque pega o que teste funcional não
   pega. Exige decisão explícita — o `AGENTS.md` hoje proíbe adicionar E2E sem ela.
3. **Serviço de visual review** (custo alto): fora de escopo.

**Resultado:** adotada a opção 2, já a partir da Fatia 0. Toda fatia precisa de E2E antes de sua
flag ser considerada pronta para produção, e toda tela redesenhada precisa de baseline visual nos
dois temas. As duas armadilhas conhecidas — fonte/plataforma e animação de entrada — são tratadas no
setup (SUC-40), não descobertas depois.

Independente disso: as capturas em `docs/design_handoff_suoac_redesign/screenshots/` são a referência
de aceite visual de cada fatia, e o `.dc.html` é a fonte da verdade quando a captura e o HTML
divergirem.

---

## 9. Mudanças no `AGENTS.md` durante a transição

As regras abaixo conflitavam com o redesign. **Todas já foram aplicadas no `AGENTS.md` em
09/10/2026** — o registro fica aqui como histórico da decisão:

1. **Mobile-first (§6).** Suspensa para slices do redesign em 09/10/2026 (P2/P3). **Superada em
   26/10/2026 (SUC-83):** o web passou a ser responsivo em três larguras, e a redação abaixo ficou
   como histórico.
   Redação proposta: _"Durante o redesign (ver `SUOAC_ESTRATEGIA_REDESIGN.md`), telas novas são
   desktop-first com largura mínima de 1280px. Telas v1 permanecem responsivas. A fase mobile
   acontece após o corte do legado e cobre apenas funcionalidades essenciais."_
2. **Tema único.** O `AGENTS.md` não prevê tema escuro. Acrescentar a regra de que todo token novo
   precisa de par claro/escuro, e que CSS Module nunca declara cor fora de `var(--suoac-*)`.
3. **E2E proibido sem decisão (§8).** Se adotarmos Playwright visual (§8), a decisão vira uma linha
   no `AGENTS.md` delimitando o escopo: _visual regression apenas, não E2E funcional._

Enquanto essas edições não acontecem, qualquer agente trabalhando no repositório vai seguir a regra
antiga e produzir trabalho que precisa ser refeito. **Editar o `AGENTS.md` faz parte da Fatia 0.**

---

## 10. Fluxo de trabalho por fatia

Sequência fixa, repetida em cada fatia:

1. **Contrato de API** acordado e implementado em staging (quando houver dependência).
2. **Branch curta a partir de `develop`**, uma por card, no padrão `tipo/suc-XX-descricao-curta`
   (`.claude/rules/compartilhado/branches-e-prs.md`). Branch longa de redesign é exatamente o que o
   Branch by Abstraction existe para evitar; se a fatia não cabe em PRs de poucos dias, ela está
   grande demais e deve ser subdividida.
3. **PR 1 — slice novo sem fachada.** O código `-next` entra no repositório sem estar ligado a
   nenhuma rota. Inerte, revisável, com testes.
4. **PR 2 — flag + fachada.** A rota passa a escolher. Flag desligada por padrão
   (`defaultValue: false`, como o helper já faz). Issue de remoção criada.
5. **Validação em staging** com a flag ligada.
6. **Produção**: flag ligada no fim do redesign, junto com as demais abas (§4.6).
7. **Observação** pelo período definido em §6.
8. **PR 3 — corte.** Apaga o antigo, renomeia o novo, remove a flag.

Cada um desses PRs roda `yarn run check` e é pequeno o suficiente para ser revisado de verdade.

### 10.1 Onde o desenho novo é feito (18/12/2026, SUC-98)

O Claude Design independente, onde o handoff nasceu, fechou em 14/12/2026. O desenho passou para
artifacts do claude.ai, em quatro peças com papel fixo e um fluxo de mão única: código → design
system → canvas → handoff → implementação.

| Peça                       | Onde                                        | Papel                                                                                                |
| -------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Código                     | `app/globals.css` e `src/shared/ui`         | Fonte dos tokens e dos componentes. Toda mudança de token ou componente começa aqui.                 |
| Design system "SUOAC"      | artifact do tipo Design System no claude.ai | Espelho do código, com os mesmos nomes `--suoac-*`. A página fica travada: token não se ajusta lá.   |
| Canvas "SUOAC Telas novas" | artifact do tipo Design no claude.ai        | Rascunho e revisão dos desenhos novos, com uma página por card de desenho e a chave do card no nome. |
| Handoff                    | `docs/design_handoff_suoac_redesign/`       | Especificação versionada. É o único lugar de onde se implementa.                                     |

O projeto original do Claude Design também foi movido para o claude.ai ("SUOAC Redesign original").
Ele fica só como arquivo de consulta, porque em 18/12/2026 os protótipos dele eram idênticos aos do
handoff. Lá estão também o Dashboard v2 e os anexos da época. Desenho novo não é feito nele.

Um card de desenho segue esta sequência:

1. O card vai para `Em andamento`, e o canvas ganha uma página com a chave do card no nome.
2. Se a tela já existe num protótipo do handoff, só essa tela vira prancheta de partida. O protótipo
   inteiro não é convertido.
3. O desenho usa o design system instalado no canvas, nas três larguras e nos dois temas.
4. A revisão acontece no canvas. As decisões de produto vão para comentários do card.
5. Aprovado, o desenho entra no handoff pelo PR do card: os `.dc.html` exportados, as capturas em
   `screenshots/` e uma seção no README, com a lista de arquivos atualizada.
6. Os cards de implementação citam o arquivo do handoff, nunca o link do canvas.

Regras que valem junto com esse fluxo:

- **O handoff cresce por acréscimo.** Card de desenho traz arquivo novo, e protótipo que já está no
  handoff não é reescrito. Quando um desenho novo substitui parte de um antigo, o README diz qual
  vale, como já faz com o `SUOAC Dashboard.dc.html`.
- **O design system acompanha o código.** Depois de mudar `globals.css` ou `shared/ui`, o design
  system é sincronizado de novo. O canvas copia os tokens ao instalar o design system, então uma
  página aberta antes da mudança precisa reinstalá-lo.
- **A versão oficial é a do git.** O canvas não guarda histórico de versões para quem edita. Antes de
  mudar muito uma página já aprovada, faça uma cópia dela com "Duplicate".

---

## 11. Riscos

| Risco                                         | Mitigação                                                                                                                                                                                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flags acumulam e o legado nunca morre         | Teto de 2 flags de redesign vivas em produção (§4.2), com uma exceção na ativação final (§4.6); corte é PR próprio e priorizado.                                                                                                                    |
| Shell novo com abas v1 dentro fica incoerente | Não vai para produção: o shell só liga com todas as abas prontas (§4.6). Em staging, o escopo de contenção de tema evita o pior (ilegibilidade). Priorizar as abas logo após a Fatia 2.                                                             |
| API nova atrasa e trava a fila                | Fatia 5 (Financeiro) é a de menor dependência — serve de fatia de folga para não parar o front.                                                                                                                                                     |
| Tema escuro vaza para telas não redesenhadas  | `LegacyThemeScope` (§3.3), removido no corte final.                                                                                                                                                                                                 |
| Fatia redesenhada sem desenho de celular      | O card de cada fatia exige o desenho nas três larguras antes de começar. Na Fatia 2, resolvido em 28/10/2026: o handoff cobre o painel nas três larguras, e o que falta desenhar virou card impeditivo (§5.1). As Fatias 3 a 9 conferem ao começar. |
| Duplicação `-next` vira permanente            | Cada slice `-next` tem issue de corte desde o nascimento; o sufixo torna o débito visível em qualquer `ls`.                                                                                                                                         |

---

## 12. Rastreamento no Jira

Projeto **SUOAC (`SUC`)** em `https://fioravantechiozzi.atlassian.net`. Cada fatia é um épico; o
trabalho de backend fica no mesmo projeto, com label `backend`, dentro do épico da fatia que o
consome — a dependência front/API precisa ficar visível no mesmo board.

| Fatia                        | Épico  | Detalhamento       |
| ---------------------------- | ------ | ------------------ |
| 0 — Fundação                 | SUC-4  | histórias criadas  |
| 1 — Login e acesso           | SUC-5  | histórias criadas  |
| 2 — Shell do evento          | SUC-6  | histórias criadas  |
| 3 — Visão geral e ocupação   | SUC-7  | histórias criadas  |
| 4 — Passageiros e importação | SUC-8  | histórias criadas  |
| 5 — Financeiro               | SUC-9  | quebrar ao iniciar |
| 6 — Congregações             | SUC-10 | quebrar ao iniciar |
| 7 — Ônibus                   | SUC-11 | quebrar ao iniciar |
| 8 — Listas e exportações     | SUC-12 | quebrar ao iniciar |
| 9 — Busca e notificações     | SUC-13 | quebrar ao iniciar |
| 10 — Corte final             | SUC-14 | quebrar ao iniciar |

As fatias 5 a 10 ganham histórias **no início da própria fatia**, não agora: o contrato de API de
cada uma muda o formato das histórias de front, e card escrito com seis meses de antecedência é card
reescrito. A Fatia 2 foi quebrada em 28/10/2026, do SUC-96 ao SUC-116, mais o SUC-118, aberto
durante o SUC-105 (§5.1). A devolução de evento cancelado (SUC-100) foi para o épico da Fatia 5.
A Fatia 3 foi quebrada em 23/12/2026, do SUC-142 ao SUC-155 (§5.2).
A Fatia 4 foi quebrada em 29/12/2026, do SUC-157 ao SUC-168 (§5.3).

Labels em uso: `redesign`, `fatia-N`, `frontend`, `backend`, `design-system`, `feature-flags`,
`corte-legado`, `divida-temporaria`, `decisao`, `testes`, `documentacao`, `bug`.

---

## 13. Fontes

Padrões e práticas que fundamentam este documento:

- [Embracing the Strangler Fig pattern for legacy modernization — Thoughtworks](https://www.thoughtworks.com/insights/articles/embracing-strangler-fig-pattern-legacy-modernization-part-three)
- [The Strangler Fig Pattern — Steve Kinney, Enterprise UI](https://stevekinney.com/courses/enterprise-ui/strangler-fig-introduction)
- [The strangler fig pattern: modernizing without a big-bang rewrite — Netguru](https://www.netguru.com/blog/strangler-fig-pattern-guide)
- [Make Large Scale Changes Incrementally with Branch By Abstraction — Continuous Delivery](https://continuousdelivery.com/2011/05/make-large-scale-changes-incrementally-with-branch-by-abstraction/)
- [How to Branch by Abstraction with Feature Flags — Harness](https://www.harness.io/blog/branch-by-abstraction)
- [11 best practices for building and scaling feature flag systems — Unleash](https://docs.getunleash.io/guides/feature-flag-best-practices)
- [The Engineer's Guide To Feature Flag Technical Debt — GrowthBook](https://www.growthbook.io/blog/engineering-guide-feature-flag-technical-debt)
- [Feature Flag Governance: Lifecycle Best Practices](https://beefed.ai/en/feature-flag-governance-lifecycle-best-practices)
- [Implementing Feature Flagging with the Next.js App Router — Aurora Scharff](https://aurorascharff.no/posts/implementing-feature-flagging-with-nextjs-app-router/)
- [Flags SDK — Precompute](https://flags-sdk.dev/concepts/precompute)
- [Flags Explorer — Reference (Vercel)](https://vercel.com/docs/feature-flags/flags-explorer/reference)
- [Introducing feature flag management from the Vercel Toolbar](https://vercel.com/blog/toolbar-feature-flags)
- [The developer's guide to design tokens and CSS variables — Penpot](https://penpot.app/blog/the-developers-guide-to-design-tokens-and-css-variables/)
- [Design Token-Based UI Architecture — Martin Fowler](https://martinfowler.com/articles/design-token-based-ui-architecture.html)
- [Move from standalone Claude Design to Claude — Claude Help Center](https://support.claude.com/en/articles/17440474-move-from-standalone-claude-design-to-claude)
- [Share session output as artifacts (`/design-sync`) — Claude Code Docs](https://code.claude.com/docs/en/artifacts)
- [Building a Dark Mode System in Next.js App Router — Without Layout Flash](https://dev.to/aon_infotech_3a1b6ff525fc/building-a-dark-mode-system-in-nextjs-app-router-without-layout-flash-5gf9)
- [Playwright Visual Regression: Baselines, Flake & CI Guide](https://testquality.com/playwright-visual-regression-guide/)
