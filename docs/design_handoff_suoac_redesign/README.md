# Handoff: Redesign SUOAC (Dashboard do circuito + Login + Convite)

## Visão geral
Redesign do painel do **Coordenador do arranjo de ônibus no circuito** no SUOAC: gestão de eventos (congressos/assembleias), ônibus, passageiros, pagamentos, congregações e listas de embarque. Inclui login, recuperação de senha, primeiro acesso por convite, **autocadastro de circuito** e **alteração de senha com o usuário logado** (seção 12).

Repositório alvo: `Fioravante1/suoac-front` (branch `main`). Tokens base vieram de `app/globals.css` e `src/app/styles/theme-tokens.ts`; o shell atual (`src/widgets/app-shell/ui/*`, menu lateral) é **substituído** pela navegação descrita abaixo.

## Sobre os arquivos
Os arquivos `.dc.html` são **referências de design em HTML** — protótipos que mostram aparência e comportamento, não código de produção. A tarefa é **recriá-los no ambiente existente do `suoac-front`** (Next.js/React, padrões e bibliotecas já usados no repo). Abra os arquivos no navegador (precisam do `support.js` ao lado) para ver e interagir. Toda a lógica de dados é mockada no próprio arquivo (classe `Component`), servindo como especificação das regras.

## Fidelidade
**Alta fidelidade.** Cores, tipografia, espaçamentos, raios, sombras, estados e microinterações são finais. Recriar pixel-perfect usando os componentes do codebase. Tema claro e escuro são ambos finais.

---

## Nomenclatura de privilégios
Nunca usar "coordenador" sozinho: existe também o **coordenador do corpo de anciãos**. Sempre escrever **Coordenador do arranjo de ônibus no circuito** / **na congregação** (forma curta aceitável em espaços estreitos: "Coord. do arranjo").

## Navegação (sem menu lateral)
Dashboard: desktop ≥ 1280px, tablet (760–1279px) e celular (< 760px) na seção 10. Login e Convite são responsivos (ver seção 9). Fonte única: **Geist** (400/500/600/700, Google Fonts).

### Faixa fixa do evento (topo, fundo `--navy`)
Altura 68px, padding horizontal 40px, texto branco. Da esquerda para a direita:
- Logo (`assets/logo-mark-dark.png`, 34×34, radius 9) + "SUOAC" (700 17px, letter-spacing .05em) / "Circuito SP-17" (400 12px, branco 66%).
- Divisor 1px×24px (branco 15%).
- **Seletor de evento**: botão 38px, radius 12, borda branco 14%, ponto de status 8px + nome + período (branco 60%). Abre dropdown 360px (surface, radius 16, sombra `0 24px 60px rgb(13 43 69/.28)`) com eventos do circuito (nome, período · status, check no ativo) e ação **"Criar novo evento"** (primary, 600 14px).
- Espaçador.
- **Busca** (ícone lupa 40×40, atalho ⌘K): abre paleta de comandos centralizada com busca de passageiros, congregações, ônibus e ações.
- **Notificações**: popover com feed; "marcar todas como lidas".
- **Encerrar inscrições**: abre confirmação "Encerrar inscrições agora?" com consequências; após confirmar, o estado do evento muda (ponto de status e rótulos).
- **Cadastrar passageiro** (primário): abre o modal "Novo passageiro" (ver abaixo). É o único ponto para cadastro avulso.
- **Avatar** do usuário: popover com nome, **circuito** e **privilégio "Coordenador do arranjo de ônibus no circuito"**, troca de tema claro/escuro, **Alterar senha** (abre o modal da seção 12) e sair.

Abaixo da faixa: resumo do evento (contagem regressiva "Faltam N dias", KPIs) e **abas**: Visão geral · Passageiros · Financeiro · Congregações · Ônibus · Listas e exportações. Estado `tabC`.

### Dock
Barra flutuante inferior com ações rápidas (estado `dockOpen`).

---

## Telas

### 1. Visão geral
- **Ocupação dos ônibus**: seletor de dias (Sexta/Sábado/Domingo) + filtros rápidos (todos, lotados, com vagas…). Mostra **4 ônibus por vez** desenhados com poltronas (46 lugares); **setas** navegam entre páginas quando há mais (ex.: 19 ônibus/dia). Poltronas animam ao entrar.
- **Clique em um ônibus** → modal central "embarque" com a planta do ônibus e lista de passageiros daquele ônibus/dia (busca, status de pagamento, poltrona). Não usar drawer lateral.
- **Ranking de pagamento · 10 primeiras** congregações.
- **Precisa da sua atenção**: pendências acionáveis.
- **Rastreamento dos ônibus**: quem compartilha localização ("Quem compartilha a localização?" modal).

### 2. Passageiros
- Lista paginada com busca, filtros por congregação, pagamento, dias e ordenação ("Inscritos recentemente" etc.). Linha expansível com detalhes (RG, dias, ônibus/poltrona por dia, pagamentos).
- Seleção múltipla com ações em lote.
- Botão primário da aba: **"Importar lista"** (não duplica "Cadastrar passageiro").
- **Importar lista de passageiros** (modal 820px, 2 etapas com indicador):
  1. *Arquivo*: dropzone (.xlsx/.xls/.csv), estado de arraste (borda/fundo primary, ícone sobe 6px), "Baixar modelo", "Usar exemplo". Colunas exigidas: Nome e RG.
  2. *Revisão*: congregação (dropdown abre **abaixo**), dias de viagem (cards com "N lugares livres"; vermelho se insuficiente). Chips de contagem. Tabela: checkbox · Nome+nota · RG · Situação. Classificação por RG: **Novo** (info), **Cadastro anterior** ("Viajou em …", primary), **Já inscrito · ignorado** (desabilitado), **RG incompleto** (input inline, formato `00.000.000-0`, vira "RG corrigido"). Rodapé: resumo "N × D dias · R$ X a receber" (R$ 40/dia/passageiro) e CTA "Importar N passageiros".
  - Ao confirmar: aloca nas primeiras poltronas livres, status Pendente, vai para Passageiros ordenado por recentes, toast de sucesso.

### 3. Financeiro
Total previsto/recebido/pendente, gráfico por congregação (hover), ordenação, lista de pagamentos. **Registrar pagamento** (modal): busca passageiro, valor, método; status **Parcial exige informar o valor pago**.

### 4. Congregações
- Filtro rápido por congregação em **chips com nome completo** (sem iniciais), suporta 20+ congregações com rolagem/“ver todas”.
- Cards/linhas por congregação: inscritos, pagamento, coordenador, por dia.
- **Nova congregação** (modal): nome, **código da congregação (obrigatório)**, **Coordenador do arranjo de ônibus na congregação** (nome, telefone, e-mail, enviar convite). Sem campo de assistente: nota informativa "O assistente é escolhido pelo coordenador da congregação, depois que ele aceitar o convite."

### 5. Ônibus
Lista por dia com ocupação, motorista/empresa. **Adicionar ônibus** (modal). **Excluir ônibus**: confirmação que mostra quantos passageiros serão realocados; ao excluir, passageiros vão para os próximos ônibus com vaga e os ônibus são renumerados (ver `deleteBus()`).

### 6. Listas e exportações
Geração de lista de embarque por ônibus/dia e por congregação, escolha de colunas, prévia do documento. Na lista de embarque: **congregação no cabeçalho** (não como coluna), **sem coluna de assinatura**, **sem hora de saída**.

### Modal "Novo passageiro"
Modal central (não drawer). Busca em **registros de eventos anteriores** por nome/RG (sugestões com "Viajou em …"); se não existir, opção de **cadastrar novo passageiro**. Campos: nome, RG, congregação (dropdown abre abaixo do campo), dias, pagamento (Pago/Parcial/Pendente; Parcial pede valor). Ao salvar: animação de "bilhete" e toast.

### 8. Aceite de convite (`SUOAC Convite.dc.html`)
Link enviado pelo coordenador do circuito **somente ao Coordenador do arranjo de ônibus na congregação**. O assistente não entra por convite: é promovido pelo próprio coordenador da congregação. Mesmo layout dividido do login.
- **Painel esquerdo**: título "{Nome} convidou você para o arranjo de ônibus" + cartão-ingresso (fundo `rgb(255 255 255/.05)`, divisórias tracejadas): privilégio, congregação + código, circuito + cidade, remetente (avatar + papel). Selo de status na linha de "Privilégio": *Aguardando você* (âmbar, pulse) → *Aceito* (verde, animação stamp) / *Recusado* / *Expirado*. Validade abaixo do cartão.
- **Etapa 1 – Dados**: nome e celular pré-preenchidos pelo convite (editáveis, máscara `(00) 00000-0000`); e-mail travado com "Verificado pelo convite" (é o login). Link "Não é você? Recusar convite".
- **Etapa 2 – Senha**: mesmo padrão da Nova senha (medidor 4 níveis, requisitos 2×2, confirmação em tempo real) + aceite de termos. CTA "Aceitar convite e entrar".
- **Sucesso**: "Bem-vindo, {nome}!", resumo (privilégio, congregação, login), "Entrar no painel". Coordenador do circuito é notificado.
- **Recusar**: motivos em lista (radio), botões Voltar / Recusar (`--crit`).
- **Expirado**: aviso (convites valem 7 dias) + "Pedir novo convite" → "Pedido enviado".
- Props do protótipo: `inviteState` (valido/expirado), `theme`.

### 7. Login (`SUOAC Login.dc.html`)
Layout dividido: painel escuro `#0d2b45` à esquerda com **timeline** animada das etapas do evento (linha verde progressiva sincronizada com os itens; sem trilho de fundo), formulário à direita (surface).
- **Login**: e-mail, senha (mostrar/ocultar), lembrar, "Esqueci a senha", erro com shake.
- **Esqueci a senha**: envio de link + estado de confirmação.
- **Nova senha** (link do e-mail; no protótipo: `#nova-senha`, prop `startView=reset` ou botão "Abrir link do e-mail (demo)"):
  - Chip com a conta (e-mail) + contagem regressiva de validade do link (30 min).
  - Campos "Nova senha" e "Confirme a nova senha" (50px, radius 14, ícone cadeado, mostrar/ocultar).
  - Medidor de força em 4 segmentos (Fraca `--crit` → Razoável `--attn` → Boa `--primary` → Forte `--succ`).
  - Requisitos em grade 2×2 marcados em tempo real: 8+ caracteres, maiúscula, número, símbolo.
  - Confirmação mostra "✓ As senhas coincidem" / "As senhas não coincidem"; borda verde/vermelha.
  - Checkbox "Sair de todos os outros dispositivos" (marcado por padrão).
  - CTA "Salvar nova senha" (54px) com spinner; erros no topo com shake. Enter envia.
  - Sucesso: ícone escudo, "Senha alterada", resumo (conta, outros dispositivos), botão "Entrar no painel" com barra de progresso de 5s e redirecionamento automático.
- **Recebeu um convite?**: coordenadores de congregação entram pelo link recebido.
- **Autocadastro do circuito** ("Seu circuito ainda não usa o SUOAC?"), barra de progresso em 3 etapas:
  1. Seus dados: nome, e-mail (validação), celular (máscara `(00) 00000-0000`), senha ≥ 8 com medidor de força (4 barras).
  2. Circuito: código (ex.: SP-17, maiúsculas), cidade, UF (2 letras), privilégio fixo "Coordenador do arranjo de ônibus no circuito", aceite de termos.
  3. Congregações: **a primeira linha é a congregação do próprio coordenador — nome e código obrigatórios**; demais opcionais (adicionar/remover; código obrigatório se nome preenchido). "Adicionar as outras depois".
  4. Confirmação de e-mail: código de 6 dígitos (caixas individuais, reenviar).
  5. Sucesso: resumo (coordenador, circuito, sua congregação, total) → "Ir para o painel".
  Erros aparecem em faixa `--crit-s`/`--crit` acima do formulário.

### 9. Responsivo: celular e tablet (Login + Convite)
O app é uma única web responsiva (sem app nativo). Breakpoints por largura da janela (`window.innerWidth`, estado `vw`):
- **Celular (< 760px)**
  - Login (tela inicial) e Convite: painel navy vira **cabeçalho compacto** (padding 24–28px 20px 52px, título 24px, texto 15px); **timeline oculta**. O formulário fica num **cartão sobreposto** (`margin-top:-28px`, radius `26px 26px 0 0`, fundo `--bg`, padding 20–22px 20px).
  - Demais telas do Login (esqueci, link enviado, nova senha, cadastro 1–5): painel navy **oculto**; topo com logo 34px + "SUOAC" à esquerda e alternar tema à direita; formulário alinhado ao topo, padding 16–20px.
  - Convite: cartão-ingresso mantido, com padding menor (cabeçalho 16px 18px, células 12px 18px, privilégio 16px).
  - Requisitos de senha em **1 coluna**; títulos H2 26–28px.
  - Inputs com **fonte 16px** (evita zoom automático no iOS). Texto "Manter conectado **neste dispositivo**".
- **Tablet retrato (760–1023px)**: mesma estrutura em coluna única; cabeçalho navy maior (padding 56px 64px 96px, título 32px, texto 17px), cartão sobreposto `margin-top:-40px`, radius 32px, padding 28–32px 48px; timeline oculta; requisitos de senha em 2 colunas.
- **Tablet paisagem / desktop (≥ 1024px)**: layout dividido original. Entre 1024–1199px, padding reduzido (painel 40px, formulário 28px 32px).
- Containers com padding usam `box-sizing:border-box` para não gerar rolagem horizontal/vertical extra.
- Protótipo: hashes abrem estados direto — Login: `#erro #esqueci #link-enviado #nova-senha #nova-senha-preenchida #senha-alterada #cadastro-1…#cadastro-5`; Convite: `#senha #aceito #recusar #recusado #expirado #pedido-enviado`.

---

## Interações e animações
- Popovers/dropdowns: `rise` 0.2s `cubic-bezier(.2,.8,.2,1)` (opacity 0 + translateY 10px → 0). Fecham por clique fora (overlay transparente fixo).
- Modais: overlay `rgb(10 26 41/.55)` + `backdrop-filter: blur(4px)`; entrada `popC2` 0.3s (translateY 16px, scale .97). Sempre **centrais**, nunca laterais.
- Linhas de lista: `rise` com stagger 25ms (máx. 0.4s).
- Barras: `grow` (scaleX 0→1). Poltronas: `seat` (scale .6→1). Gráficos: `draw` (stroke-dashoffset).
- Troca de tema: transição de background/color 0.3s.
- Toast inferior central (`pop`), some sozinho.
- Botões primários: hover `--primary-d`; ghost: hover `--muted`.
- Inputs: focus borda `--primary` + `box-shadow: 0 0 0 4px var(--primary-s)`.

## Estado (principal)
`tabC` (aba), `evIdx` (evento), `selDay`, `busPage`, `busFilter`, `busView`; modais: `evOpen, notifOpen, userOpen, searchOpen, confirmOpen, drawerOpen (novo passageiro), payOpen, ncOpen (nova congregação), abOpen (adicionar ônibus), delBus, shOpen, impOpen/imp, pwOpen/pw (alterar senha)`; filtros de Passageiros `pq, pCong, pPay, pDays, pSort, pPage, pSel`; Financeiro `finSort, finHover`; Congregações `cgF, cgQ, cgDay`; Listas `lxCols, lxBusAll`. Dados: eventos → dias → ônibus (46 lugares) → passageiros (`legs[dia] = {bus, seat}`, `status`, `total`, `paid`), congregações (nome, código, coordenador, assistente), histórico de passageiros de eventos anteriores (busca por nome/RG).

## Design tokens
Aplicar via CSS custom properties (no protótipo, escopadas em `[data-art]`; tema escuro em `[data-theme="dark"]`).

| Token | Claro | Escuro |
|---|---|---|
| --bg | #f7f9f8 | #0e1413 |
| --surface | #ffffff | #151d1b |
| --muted | #f1f5f3 | #1c2623 |
| --border | #e3e8e6 | #25312e |
| --border2 | #cfd8d4 | #34433f |
| --text | #1e1f24 | #e9efed |
| --text2 | #667085 | #9aa8a3 |
| --primary | #1f6e5a | #4fb393 |
| --primary-d | #174e40 | #7fcfb4 |
| --primary-s | #e6f4ef | #183229 |
| --on-primary | #ffffff | #0e1413 |
| --navy | #0d2b45 | #0a1a29 |
| --succ / -s | #2e9e5b / #e7f6ee | #4cc07c / #163121 |
| --attn / -t / -s | #f5b700 / #8a6d00 / #fff4cf | #f2c14b / #f2c14b / #342b10 |
| --crit / -s | #d64545 / #fdecec | #f07272 / #3a1d1d |
| --info / -s | #2f6fed / #e8f0ff | #82a9ff / #18233d |
| --glass | rgb(255 255 255/.78) | rgb(21 29 27/.78) |
| --shadow | 0 1px 2px rgb(16 24 40/.04), 0 8px 24px rgb(31 110 90/.06) | 0 1px 2px rgb(0 0 0/.3), 0 8px 24px rgb(0 0 0/.25) |

Fundo da página fora do app: `#e4e9e7`. Links: `#1f6e5a`, hover `#174e40`.

**Tipografia (Geist)**: 12/400-500 (labels, uppercase + letter-spacing .04em em cabeçalhos de seção), 13, 14 (corpo), 15–16 (botões/inputs), 17–20 (títulos de card), 22–28 (títulos de modal/aba, letter-spacing −0.01/−0.02em), 32–44 (KPIs), 64 (contagem regressiva). Números com `font-variant-numeric: tabular-nums`.

**Raios**: 6 (checkbox), 8–10 (itens de lista, botões pequenos), 11–13 (inputs/botões 40–48px), 14–16 (cards, dropdowns), 18–22 (modais, cards grandes), 999 (pills/chips).

**Sombras**: dropdown `0 24px 60px rgb(13 43 69/.28)`; menu `0 18px 40px rgb(13 43 69/.2)`; modal `0 40px 100px rgb(10 26 41/.45)`; botão primário `0 6px 16px rgb(31 110 90/.25)` (login: `0 10px 24px rgb(31 110 90/.28)`).

**Espaçamento**: múltiplos de 2/4 — gaps 4, 6, 8, 10, 12, 14, 16, 18, 22, 24, 28; padding de página 40px; modais 22–28px.

**Alturas**: botões/inputs 36, 40, 42, 44, 46, 48, 54px (CTA login). Ícones stroke 1.8–2.2, 15–18px (estilo Lucide).

## Assets
- `assets/logo-mark.png` (tema claro) e `assets/logo-mark-dark.png` (sobre navy) — recortados de `public/logo.png` / `public/logo_simple_sidebar.png` do repo.
- Ícones: SVG inline estilo Lucide; usar a biblioteca de ícones do codebase (ex.: `lucide-react`).

## Arquivos
- `SUOAC Dashboard.dc.html` — versão antiga da navegação (histórico; **não usar** como referência).
- `SUOAC Login.dc.html` — login, recuperação, nova senha e autocadastro do circuito.
- `SUOAC Convite.dc.html` — cadastro do coordenador da congregação pelo link de convite.
- `SUOAC Dashboard Mobile.dc.html` — dashboard para celular e tablet (ver seção 10).
- `SUOAC Lacunas.dc.html` + `SUOAC Lacunas Vitrine.dc.html` — estados e papéis (seção 11).
- `SUOAC Dashboard v3.dc.html` — **painel desktop (fonte da verdade)**, com rascunho, cancelado, sem evento, criar/editar evento e papéis da congregação integrados (seção 11) e modal Alterar senha (seção 12).
- `SUOAC Mobile.dc.html` — vitrine com as 19 telas em celular (390×844), agrupadas por fluxo.
- `SUOAC Tablet.dc.html` — vitrine em tablet: 9 telas em retrato (820×1180) e 3 em paisagem (1180×820).
- `support.js` — runtime necessário apenas para abrir os protótipos no navegador.
- `congregacoes-do-evento/` — escolha das congregações que participam do evento, em desktop, celular e tablet (seção 13). Pasta própria, com cópia do `support.js` e do design system, porque veio do canvas novo.
- `meu-perfil/` — tela Meu perfil e como se chega a ela, em desktop, celular e tablet (seção 14). Pasta própria pelo mesmo motivo.
- `pagamentos-da-congregacao/` — aba Pagamentos dos papéis da congregação (seção 15) e remoção de um pagamento na ficha do passageiro (seção 16), em desktop, celular e tablet. Pasta própria pelo mesmo motivo.
- `ocupacao-dos-onibus/` — estados da ocupação na Visão geral, embarque do ônibus e troca de poltrona (seção 17), em desktop, celular e tablet. Pasta própria pelo mesmo motivo.
- `passageiros/` — aba Passageiros: Cadastro geral, estados da lista e da ficha, inscrição, pagamento em lote e importação (seção 18), em desktop, celular e tablet. Pasta própria pelo mesmo motivo.
- `assets/` — logos.
- `screenshots/` — capturas de referência (tema escuro, reduzidas para caber na tela; alguns textos quebram linha só por causa da redução — o HTML é a referência final): visão geral, ocupação, passageiros, importar lista, financeiro, congregações, ônibus, listas e exportações, novo passageiro, login, cadastro do circuito, nova senha e aceite de convite (dados, senha, aceito). As capturas 18 a 25 são da escolha das congregações (seção 13) as 26 a 37, de Meu perfil (seção 14), as 38 a 55, dos Pagamentos da congregação (seção 15), as 56 a 67, da remoção de pagamento (seção 16), as 68 a 103, da ocupação dos ônibus (seção 17), e as 104 a 208, da aba Passageiros (seção 18), em tamanho real e nos dois temas.


### 10. Dashboard em celular e tablet
- **Celular (< 760px): app próprio** — `SUOAC Dashboard Mobile.dc.html` (largura máx. 440px). Não é o desktop comprimido.
  - Navegação inferior fixa (vidro + blur): Início · Passageiros · **FAB central "+" (Cadastrar passageiro)** · Financeiro · Mais. Alvos ≥ 44px.
  - Topo navy compacto (64px): nome do evento abre sheet de eventos; busca (tela cheia), notificações (sheet), avatar → aba Mais.
  - **Início**: hero navy (dias 23/24/25, "Faltam 16 dias", stepper de 4 etapas com rótulo, Encerrar inscrições); KPIs 2×2 tocáveis; Ocupação com segmentado Sex/Sáb/Dom, número de lugares livres, chips Todos/Com vagas/Lotados e carrossel horizontal (scroll-snap) de ônibus com mapa de assentos deitado (12×4); Atenção; Top 5 de menor % pago.
  - **Passageiros**: busca + chips sticky (status e congregação → sheet); linhas com avatar na cor do status, congregação, dias (SEX/SÁB/DOM), pílula de status e valor em aberto; toque abre sheet com viagens, pagamento e ações; menu ⋯ com Importar/Exportar.
  - **Financeiro**: card navy (arrecadado, barra pago/parcial/pendente, Ver em aberto, Registrar), aviso de ritmo, segmentado Por congregação / Últimos pagamentos.
  - **Mais**: card de conta (privilégio "Coordenador do arranjo de ônibus no circuito"), atalhos para Ônibus, Congregações, Listas (telas empilhadas com "‹ Mais" e ação no topo), tema escuro, **alterar senha** (tela cheia no celular, modal 620px no tablet — seção 12; não envia mais link por e-mail direto), sair.
  - Todos os detalhes e ações abrem como **bottom sheets** (alça, fundo escurecido, máx. 86–92vh): passageiro, ônibus (mapa vertical + lista), congregação, registrar pagamento (valor grande, atalhos R$ 40/80/120, Pix/Dinheiro/Cartão), exportar lista (dia + formato PDF/Excel/WhatsApp), confirmar encerramento.
  - **Cadastrar passageiro**: tela cheia; primeiro busca no histórico do circuito ("Usar" preenche), ou "Cadastrar como novo"; formulário com dias (mostrando lugares livres), pagamento Pendente/Parcial/Pago (Parcial abre campo de valor) e rodapé fixo com total + Cadastrar.
  - Inputs 16px (sem zoom no iOS). Estados por hash: `#inicio #passageiros #financeiro #mais #congregacoes #onibus #listas #cadastrar #cadastrar-form #sheet-onibus #sheet-passageiro #sheet-congregacao #alterar-senha #alterar-senha-preenchida #alterar-senha-email #senha-alterada`.
- **Tablet (760–1279px)**: `SUOAC Dashboard Mobile.dc.html` (o mesmo app, layout próprio ≥ 760px via objeto `T`): navegação em pílula flutuante (máx. 560px, bottom 16px) com FAB; Início em grade (hero com áreas "date btn" / "steps", KPIs 4 colunas, Ocupação | Atenção + Ranking); **Passageiros em mestre-detalhe** (lista + ficha fixa 360px; toque troca a ficha); Financeiro em 2 colunas; Mais, Listas e Congregações em 2 colunas; Ônibus em 4 colunas; sheets viram **modais centrais** (540px, `popM`); Cadastrar e Busca viram modais grandes (620px, 90vh) com fundo escurecido.
- Alternativa legada para tablet: `SUOAC Dashboard v3.dc.html` — mesmo dashboard do desktop, responsivo via objeto `R` em `renderVals()` (estado `vw`): colunas laterais descem, KPIs 2×2, abas roláveis, faixa do evento empilhada, palco com 3 ônibus, linhas de passageiros em 2 linhas (grid-template-areas), modais com largura máx. 100%. A partir de 1280px = desktop.


### 11. Lacunas: estados e papéis (`SUOAC Lacunas.dc.html`)
Arquivo único e responsivo (celular < 760, tablet 760–1279, desktop ≥ 1280; estado `vw`, objeto `L`). Vitrine com as 10 telas nos 3 tamanhos: `SUOAC Lacunas Vitrine.dc.html`. Hashes entre parênteses.
- **Circuito sem evento** (`#sem-evento`): card navy com "Nenhum evento em andamento", **Criar evento** e **Duplicar o último**; lista de eventos anteriores com "Duplicar" (copia datas, valor, ônibus e congregações); resumo do circuito (congregações, coordenadores ativos, convites pendentes). Topo mostra "Nenhum evento ativo" com ponto cinza.
- **Criar / editar evento** (`#criar-evento`, `#editar-evento`): tipo (Assembleia de circuito / Congresso regional / Outro), nome, local; dias de viagem (cada dia com saída/retorno e nº de ônibus; adicionar/remover); valor por dia, prazo de inscrição e de pagamento; stepper de ônibus por dia e lugares por ônibus (padrão 46); toggles "Todas as congregações" e "Avisar coordenadores ao publicar" (desligar "Todas as congregações" abre a escolha das congregações, seção 13). Coluna lateral (sticky no desktop, abaixo no tablet/celular) com **prévia** de como as congregações veem o evento + checklist "Pronto para publicar". Ações: Salvar rascunho / **Publicar e abrir inscrições** (no celular em barra fixa inferior). Editar adiciona **zona de risco** "Cancelar evento".
- **Evento em rascunho** (`#rascunho`): pílula "Rascunho" no topo; card tracejado com progresso (3 de 5) e itens pendentes com ação (ex.: Ônibus → Adicionar); "Editar evento" / "Publicar"; nota: é possível publicar sem ônibus. Card "Ao publicar" explica o que acontece.
- **Evento cancelado** (`#cancelado`): faixa `--crit-s` com data, autor e efeitos (inscrições e pagamentos bloqueados, congregações avisadas) + "Duplicar como novo"; KPIs (afetados, a devolver, já devolvido, congregações quitadas); **devoluções por congregação** com barra e status Devolvido / Em andamento / Pendente; exportar lista.
- **Papéis da congregação**:
  - **Coordenador do arranjo de ônibus na congregação** (`#congregacao`): escopo só da própria congregação ("Jardim Paulista · Cód. 31245" no topo). Hero navy com status das inscrições, **Finalizar lista** (envia ao circuito; vira "Reabrir lista") e Cadastrar passageiro; KPIs (inscritos por dia, % pago, em aberto, lugares livres no circuito); passageiros da congregação; prazos; equipe. Navegação: Visão geral · Passageiros · Pagamentos · Equipe.
  - **Assistente** (`#assistente`): mesmo painel, "Finalizar lista" desabilitado com nota explicando que só o coordenador finaliza; sem aba Equipe.
  - **Equipe** (`#equipe`, `#equipe-vazia`): card do coordenador (entrou por convite do circuito); assistente atual com "Remover acesso" ou formulário **Promover um assistente** (nome, e-mail, telefone — opcional); tabela de permissões Coordenador × Assistente (assistente não finaliza lista nem gerencia equipe; ninguém vê outras congregações).
- **Ônibus · detalhe e edição** (`#onibus-detalhe`): planta 46 lugares (guia em `--info`), veículo e motorista (empresa, placa, motorista, telefone, ponto de embarque, saída), guia a bordo com troca, toggle de rastreamento no dia, Excluir ônibus / Lista de embarque / Salvar.

- **Integração no painel desktop** (`SUOAC Dashboard v3.dc.html`, fonte da verdade para desktop): as lacunas vivem dentro do painel real, com a mesma faixa navy, abas, cards e modais.
  - **Seletor de evento**: inclui eventos em *Rascunho* e *Cancelado*. Rascunho → pílula "Rascunho · só você vê", faixa sem timeline/abas, ações "Editar evento" / "Publicar e abrir inscrições" e painel com checklist (3 de 5) + "Ao publicar". Cancelado → pílula vermelha, ação "Duplicar como novo", faixa `--crit-s`, KPIs e devoluções por congregação.
  - **Criar novo evento / Editar evento atual** (no mesmo menu): modal central 1040px (padrão do "Novo passageiro"): formulário à esquerda (tipo, nome, local, dias, valor e prazos, ônibus por dia, lugares, toggles) e painel navy à direita com prévia + checklist. Editar tem zona de risco "Cancelar evento". Salvar rascunho → evento vira rascunho; Publicar → evento aberto.
  - **Circuito sem evento**: faixa só com o topo ("Nenhum evento ativo"), sem abas; card navy com Criar evento / Duplicar o último + eventos anteriores.
  - **Papéis da congregação**: topo mostra "Jardim Paulista · Cód. 31245", avatar e menu com o usuário do papel (Ana Souza / Paulo Lima) e o privilégio correto. Abas: Visão geral · Passageiros (filtrado na congregação) · Pagamentos (seção 15) · Equipe (só coordenador). Botão da faixa vira **Finalizar lista** (assistente: bloqueado com aviso). Visão geral com KPIs, passageiros, prazos e equipe; Equipe com promover/remover assistente e tabela de permissões.
  - **Protótipo**: menu do avatar → "Ver o protótipo como" (Circuito · Coord. na congregação · Assistente · Circuito sem evento). Hashes: `#rascunho #cancelado #sem-evento #criar-evento #editar-evento #congregacao #assistente #equipe #equipe-vazia`. Estado: `role` (circ/coord/assist), `noEvent`, `evIdx` (1 rascunho, 3 cancelado), `evForm` (create/edit), `ef`, `finalized`, `hasAssist`.
  - Ônibus · detalhe e edição segue apenas em `SUOAC Lacunas.dc.html` (`#onibus-detalhe`).
- `SUOAC Lacunas.dc.html` continua como referência de tablet e celular dessas telas; na vitrine, as molduras de desktop já abrem o painel real.


### 12. Alterar senha (usuário logado)
Entrada: menu do avatar → **Alterar senha** (`SUOAC Dashboard v3.dc.html`, todos os papéis: circuito, coordenador e assistente da congregação) e aba **Mais → Alterar senha** (`SUOAC Dashboard Mobile.dc.html`). Diferente da **Nova senha** do login (seção 7), aqui a pessoa já está autenticada: confirma a senha atual em vez de usar um link.

**Decisões de UX**
- **Modal central**, nunca drawer (padrão do projeto). Desktop 560px; tablet idem; celular < 760px no painel v3 abre ancorado embaixo (mesmo `R.mdM`/`R.mdBR` dos outros modais); no app celular é **tela cheia** com rodapé fixo (teclado + sheet não convivem bem), no tablet modal 620px.
- **Senha atual obrigatória** — protege contra quem pega o aparelho desbloqueado. Link "Esqueceu a senha atual?" ao lado do rótulo leva ao caminho por e-mail **sem sair do modal**.
- Reaproveita **exatamente** o padrão da Nova senha (medidor 4 níveis, requisitos 2×2 em tempo real, confirmação "✓ As senhas coincidem") para o usuário reconhecer as regras.
- **Erros inline** no campo que causou (texto `--crit` 13px com ícone + borda `--crit` + `shake`), não em faixa no topo: o modal é curto e o erro fica ao lado da correção. O erro some ao digitar naquele campo.
- **CTA sempre clicável**, opacidade .55 enquanto incompleto (como no login): o clique aponta o primeiro problema em vez de um botão "morto" sem explicação.
- **Desconectar os outros dispositivos**: marcado por padrão, mostra quantos e o último acesso ("3 dispositivos conectados · último acesso ontem, 21:14 (Android)"). A sessão atual **nunca** cai — rodapé diz "Você continua conectado aqui".
- Fechar (X, Cancelar, Esc, clique fora) **descarta** o que foi digitado, sem confirmação; senhas nunca ficam em estado ao reabrir.

**Anatomia (estado formulário)**
- Cabeçalho (padding 26px 28px; celular 22px 18px): ícone 44×44 radius 14 (`--primary-s`/`--primary`, cadeado), título "Alterar senha" 600 22px, subtítulo 13px `--text2` "{e-mail} · Última alteração há N meses" (ellipsis), fechar 36×36.
- **Senha atual**: rótulo 500 13px `--text2` + link "Esqueceu a senha atual?" (500 13px `--primary`). Input 48px, radius 12, borda 1.5px `--border2`, fundo `--bg`, ícone chave, mostrar/ocultar (botão 38×38 com `aria-label`), `autocomplete="current-password"`.
- Divisor 1px `--border`.
- **Nova senha**: input igual (ícone cadeado, `autocomplete="new-password"`, `aria-describedby` → requisitos) + medidor 4 segmentos 4px (Fraca `--crit` → Razoável `--attn` → Boa `--primary` → Forte `--succ`) + rótulo do nível (`aria-live="polite"`).
- **Requisitos** em `--muted`, radius 14, padding 14px 16px, grade 2×2 (1 coluna < 760px): 8+ caracteres, maiúscula, número, símbolo — bolinha 18px vira `--succ` com check.
- **Confirme a nova senha**: à direita do rótulo "✓ As senhas coincidem" (`--succ`) / "As senhas não coincidem" (`--crit`); borda vira `--succ` quando coincide.
- **Desconectar os outros dispositivos**: card clicável (borda `--border`, radius 14, padding 14px 16px), checkbox 20px radius 6 (`role="checkbox"`, `aria-checked`).
- Rodapé (fundo `--bg`, borda superior, padding 16px 28px): nota "Você continua conectado aqui" (oculta no celular) · **Cancelar** (ghost 46px) · **Alterar senha** (primário 46px, sombra `0 6px 16px rgb(31 110 90/.25)`, spinner + "Salvando…"). No celular os dois botões dividem a largura.

**Validação (ordem do clique / Enter em qualquer campo)**
1. Senha atual vazia → "Informe sua senha atual".
2. Requisitos incompletos → "A nova senha ainda não atende a todos os requisitos".
3. Nova = atual → "A nova senha precisa ser diferente da atual".
4. Confirmação diferente → "As senhas não coincidem".
5. Servidor: senha atual errada → limpa o campo, foca nele, "Senha atual incorreta · N tentativas restantes" (5 tentativas).
6. **Tentativas esgotadas**: faixa `--crit-s` no topo ("Por segurança, a troca usando a senha atual fica bloqueada por 15 minutos…") com botão **Redefinir pelo e-mail**; campos e CTA desabilitados (opacidade .45). O limite e o tempo de bloqueio vêm do backend.

**Esqueceu a senha atual** (mesmo modal, transição `slideL`)
- "Redefinir pelo e-mail": envia link para o e-mail da conta; nota em `--muted`: link vale 30 min e é de uso único; a sessão atual continua até criar a nova senha. Rodapé: ‹ Voltar · **Enviar link**.
- "Confira seu e-mail": ícone envelope `--info-s` com `pwPop`; "Reenviar em 0:59" (contagem de 60s) → vira link "Reenviar link" (toast "Link reenviado…"). Rodapé: **Concluir**. O link abre a **Nova senha** do Login (seção 7).

**Sucesso**
- Ícone escudo 60×60 `--succ-s`/`--succ` (`pwPop`), "Senha alterada" (`role="status"`), texto conforme a opção de dispositivos, resumo em `--muted` (Conta · Outros dispositivos "3 desconectados"/"Mantidos conectados" · Alterada em "Hoje, 14:32"), aviso: "Enviamos um aviso de segurança para seu e-mail…". Rodapé: **Concluir**.

**Implementação (requisitos para o front/back)**
- Endpoint autenticado com `senhaAtual`, `novaSenha`, `encerrarOutrasSessoes`; ao sucesso o backend revoga os outros refresh tokens/sessões, mantém a atual e envia e-mail de aviso.
- Rate limit por usuário (5 tentativas / 15 min) e resposta com tentativas restantes.
- Para gerenciadores de senha: o `<form>` real deve conter um campo `username` oculto visualmente (não `display:none`) com o e-mail e `autocomplete="username"`; submit nativo do form.
- Foco inicial na senha atual; Esc fecha; Enter envia; foco preso no modal (`role="dialog"`, `aria-modal`, `aria-labelledby`).
- Animações: `pwShake` (erro), `pwSpin` (spinner), `pwPop` (ícones de estado); keyframes no `<helmet>` dos dois arquivos.

**Protótipo**
- Estado: `pwOpen`, `pw` = `{ cur, p1, p2, s0–s2 (mostrar), out, focus, status: idle|loading|done, step: form|forgot|sent, err, errF (0 atual · 1 nova · 2 confirmação), tries, sentAt, at }`. Lógica em `pwVals()` (igual nos dois arquivos).
- Digite qualquer senha atual que contenha **"errada"** para simular senha incorreta; 5 erros levam ao bloqueio.
- Hashes — `SUOAC Dashboard v3.dc.html`: `#alterar-senha #alterar-senha-preenchida #alterar-senha-erro #alterar-senha-bloqueada #alterar-senha-email #senha-alterada`; `SUOAC Dashboard Mobile.dc.html`: `#alterar-senha #alterar-senha-preenchida #alterar-senha-email #senha-alterada`.
- Ainda sem captura em `screenshots/` e fora das vitrines `SUOAC Mobile.dc.html` / `SUOAC Tablet.dc.html`.

### 13. Escolha das congregações do evento (SUC-98)
Origem: canvas "SUOAC Telas novas" do claude.ai, página "SUC-98 · Congregações do evento", desenhado com o design system SUOAC (componentes reais de `src/shared/ui`: Checkbox, TextFieldNext, Button e EmptyState). Completa o formulário de criar e editar evento do `SUOAC Dashboard v3.dc.html` e do `SUOAC Lacunas.dc.html`, que terminava no interruptor "Todas as congregações participam". Arquivos em `congregacoes-do-evento/`:
- `Main.dc.html` — desktop (≥ 1280px): modal "Novo evento" (1040px) com a lista dentro do formulário. Captura 18.
- `Desktop-Editar.dc.html` — desktop, evento publicado sendo editado, tema escuro. Captura 19.
- `Celular.dc.html` — celular (< 760px): o formulário. Captura 20.
- `Celular-Seletor.dc.html`, `Celular-Busca-Vazia.dc.html`, `Celular-Nenhuma.dc.html` e `Celular-Editar.dc.html` — a sheet de escolha aberta: padrão, busca sem resultado, nenhuma marcada e evento publicado no tema escuro. Capturas 21 a 24.
- `Tablet.dc.html` — tablet (760–1279px): a escolha num modal central sobre o formulário. Captura 25.

`Main`, `Celular` e `Tablet` aceitam os ajustes `modo` (`criar` ou `editar`) e `tema` (`claro` ou `escuro`); os outros arquivos só importam um deles com os ajustes fixos. Tudo é interativo: buscar, marcar, desmarcar e confirmar.

**Regras** (fechadas no SUC-98 e implementadas na API pelo SUC-102)
- Interruptor ligado, o padrão: participam todas as congregações ativas do circuito, inclusive as criadas depois (`allCongregations: true`).
- Desligado: participam só as marcadas (`allCongregations: false` e `congregationIds`). Ao desligar, todas começam marcadas, porque é mais rápido tirar as poucas que não vão.
- Pelo menos uma marcada. Sem nenhuma, aparece "Marque pelo menos uma congregação" abaixo da lista, e o checklist da prévia desmarca "Congregações participantes" (na API, `422 CONGREGATIONS_REQUIRED`).
- Quem fica de fora não vê o evento, não recebe o aviso de publicação e não entra nas listas nem no painel. Um aviso informativo no formulário diz isso. "Avisar coordenadores ao publicar" avisa só as congregações que participam.
- Evento publicado: congregação com passageiros inscritos não pode sair (na API, `422 CONGREGATION_HAS_ENROLLMENTS`). Ela aparece marcada e travada, com o selo de cadeado e o número de inscritos ("38 inscritos"), e um aviso âmbar acima da lista explica que é preciso cancelar antes as inscrições. Sem inscritos, marcar e desmarcar é livre em rascunho e com inscrições abertas.

**Desktop**
- A lista abre dentro do cartão "Ônibus e congregações", logo abaixo do interruptor: campo "Buscar congregação" (nome, código ou cidade, sem diferença de acento), contagem ("22 de 24 participam", "As 24 marcadas", "Nenhuma marcada"), botões "Marcar todas" e "Desmarcar todas" (com busca ativa, "Marcar as N encontradas"; desmarcar nunca solta as travadas) e a lista com rolagem própria (290px, linhas de 48px com a caixa e o nome à esquerda e "Cód. 31245 · Campinas" à direita).
- Busca sem resultado: estado vazio com "Nenhuma congregação encontrada" e "Limpar busca".
- Prévia navy: linha "Visível para 22 de 24 congregações" ("Visível para todas as 24 congregações" com o interruptor ligado). O checklist "Pronto para publicar" mostra "22 de 24" sob "Congregações participantes".

**Celular**
- Com o interruptor desligado, aparece no cartão a linha "Congregações participantes · 22 de 24 participam · Escolher ›", que abre uma sheet de 776px (alça, título, subtítulo com o evento, fechar).
- Na sheet: busca, contagem, um só botão que alterna entre "Marcar todas" e "Desmarcar todas", lista com linhas de 56px (nome e, abaixo, código e cidade) e rodapé fixo "Cancelar" / "Confirmar N". A escolha só vale ao confirmar; "Cancelar" e o fechar descartam.
- Com nenhuma marcada, "Confirmar" não fecha a sheet e o erro aparece abaixo da lista.

**Tablet**
- A mesma escolha num modal central de 540 × 780px, sobre o formulário escurecido: ícone de 44px no cabeçalho, linhas de 52px com código e cidade à direita, rodapé "Cancelar" / "Confirmar N" alinhado à direita.

**Para abrir fora do canvas**
- Os arquivos são cópia exata do canvas, com uma diferença: carregam o React 18.3.1 antes de `ds/suoac/components/bundle.js`, porque o pacote do design system lê `window.React` ao carregar. No canvas, o editor já entrega o React pronto.
- Os arquivos que importam outro (`dc-import`) só abrem por um servidor local, por exemplo `python3 -m http.server` dentro da pasta.

### 14. Meu perfil (SUC-96)
Origem: canvas "SUOAC Telas novas" do claude.ai, página "SUC-96 · Meu perfil", com componentes reais do design system (TextFieldNext, PhoneFieldNext, Button, Skeleton e Spinner). É o destino do item **Meu perfil** do menu do avatar, que o `SUOAC Dashboard v3.dc.html` mostra sem tela. Arquivos em `meu-perfil/`:
- `Perfil-Desktop.dc.html`, `Perfil-Celular.dc.html` e `Perfil-Tablet.dc.html` — as bases, uma por largura. Aceitam os ajustes `tela` (`perfil` ou `entrada`), `estado` (`padrao`, `campo-invalido`, `erro-ao-salvar`, `salvando`, `carregando` ou `salvo`), `papel` (`circuito` ou `congregacao`) e `tema` (`claro` ou `escuro`).
- Os outros arquivos só importam uma base com os ajustes fixos. Desktop: `-Menu`, `-Erro-Salvar` (escuro) e `-Salvo`. Celular: `-Mais`, `-Invalido`, `-Salvando`, `-Carregando` e `-Congregacao` (escuro). Tablet: `-Mais` (escuro).
- Capturas 26 a 29 (desktop), 30 a 35 (celular) e 36 e 37 (tablet).

**Como se chega**
- Desktop: menu do avatar → **Meu perfil**, sem o "Em breve".
- Celular e tablet: tela **Mais**, primeira linha do grupo **Conta** ("Meu perfil", com o apoio "Nome e celular"). O card da conta continua informativo, porque pode conter o botão "Tentar de novo".
- Vale para os quatro papéis.

**Conteúdo**
- Identidade: iniciais, nome salvo e privilégio por extenso.
- Editáveis: **Nome** (obrigatório) e **Celular** (opcional, com máscara), este com o apoio "Só você e os responsáveis pelo arranjo no circuito veem este número."
- Só leitura, num bloco `--suoac-color-surface-muted`: **E-mail de login** ("É com ele que você entra no SUOAC. Não muda por aqui.") e **Circuito** (nome e número de congregações) ou, nos papéis da congregação, **Congregação** (nome e código, com o circuito abaixo).
- Alterar senha continua no próprio item (seção 12).

**Formato**
- Desktop: modal central de 560px. Tablet: modal central de 620px, com a altura do conteúdo; o `ModalNext` `wide` de hoje ocupa de 5vh a 5vh e precisa de um ajuste. Celular: tela cheia, com rodapé fixo.
- Rodapé: **Cancelar** e **Salvar alterações** ("Salvar" no celular, onde os dois dividem a largura).

**Comportamento**
- Salvar fica desabilitado enquanto nada muda.
- Erros no campo, durante a digitação: "Informe seu nome." e "Informe o DDD e o número completo, com 8 ou 9 dígitos." Celular em branco é aceito e apaga o número. Clicar em salvar com erro leva o foco ao primeiro campo inválido.
- Salvando: campos e botões desabilitados, spinner e "Salvando…".
- Sucesso: o modal fecha e aparece o toast "Perfil atualizado."; o nome e as iniciais mudam também no menu do avatar e na tela Mais.
- Falha: o modal continua aberto, com o que foi digitado e a faixa "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui."
- Cancelar, fechar, Esc e clique fora descartam as mudanças.

**API:** `GET` e `PATCH /users/me` já existem, e o `PATCH` aceita só `phone`. O nome editável pede acrescentar `name` a ele.

**No protótipo**
- A barra de navegação inferior foi omitida, e o conteúdo do painel atrás do modal é só ilustrativo.
- No tema escuro, o texto do botão principal aparece claro porque a cópia do design system é anterior à correção do SUC-98. Vale o código: texto em `--suoac-color-on-primary`.
- Os arquivos abrem fora do canvas do mesmo jeito que os da seção 13.

### 15. Pagamentos da congregação (SUC-97)
Origem: canvas "SUOAC Telas novas" do claude.ai, página "SUC-97 · Pagamentos da congregação". É o conteúdo da aba **Pagamentos** dos papéis da congregação, que a seção 11 cita sem tela. Parte do Financeiro do redesign: o do `SUOAC Dashboard v3.dc.html` no desktop e o do `SUOAC Dashboard Mobile.dc.html` no celular e no tablet, com o cabeçalho e a navegação do `SUOAC Lacunas.dc.html`. Arquivos em `pagamentos-da-congregacao/`:
- `Pagamentos-Desktop.dc.html`, `Pagamentos-Celular.dc.html` e `Pagamentos-Tablet.dc.html` — as bases, uma por largura. Aceitam os ajustes `tela` (`painel`, `buscar`, `pagar`, `valor-maior` ou `ultimos`), `estado` (`padrao`, `finalizada`, `prazo-encerrado`, `tudo-pago`, `carregando`, `erro` ou `vazio`), `papel` (`coordenador` ou `assistente`) e `tema` (`claro` ou `escuro`). `ultimos` só muda o celular e o tablet: no desktop, os últimos pagamentos estão sempre à vista.
- Os outros arquivos só importam uma base com os ajustes fixos. Desktop: `-Escuro`, `-Buscar`, `-Registrar` (escuro), `-Finalizada` (assistente) e `-Tudo-Pago`. Celular: `-Ultimos` (escuro), `-Buscar`, `-Registrar`, `-Valor-Maior` (escuro), `-Finalizada`, `-Prazo` (assistente), `-Vazio`, `-Carregando` e `-Erro`. Tablet: `-Registrar` (escuro).
- Capturas 38 a 43 (desktop), 44 a 53 (celular) e 54 e 55 (tablet).

**Quem usa:** o Coordenador e o Assistente do arranjo de ônibus na congregação, sempre só com os dados da própria congregação. Os dois registram pagamentos; só o Coordenador do arranjo de ônibus na congregação reabre a lista.

**Desktop**
- Abas: Visão geral · Passageiros · **Pagamentos** (com o número de passageiros que devem) · Equipe (só o Coordenador do arranjo de ônibus na congregação).
- Título com o valor por dia e o prazo; ações **Relatório** e **Registrar pagamento**.
- **Arrecadado até hoje**: valor, meta e percentual; curva acumulada com a linha da meta, a projeção tracejada, os marcos "Fim das inscrições" e "Prazo" e o detalhe do dia ao passar o mouse.
- **Em aberto**: total, quantos devem e a divisão entre sem nenhum pagamento e com pagamento parcial.
- **Ritmo de pagamento**: necessário por dia para quitar × média dos últimos 7 dias, com a mensagem de previsão.
- **Quem está devendo**, no lugar de "Por congregação": passageiro e dias, quanto pagou, barra, total e em aberto. Ordena por **Maior valor** (padrão) ou **Nome (A–Z)**. Clicar na linha abre o pagamento daquele passageiro.
- **Últimos pagamentos**: nome, forma, valor e hora.

**Celular e tablet**
- Card navy com arrecadado, barra pago/parcial/pendente, contagens, **Relatório** e **Registrar**; aviso de ritmo; segmentado **Quem deve** / **Últimos pagamentos**. Sem a curva.
- Tablet em duas colunas: resumo à esquerda, lista à direita.
- Navegação inferior: Início · Passageiros · + · **Pagamentos** · Equipe (no Assistente, Mais).

**Registrar pagamento** (modal de 540px no desktop e no tablet, sheet no celular)
1. Buscar o passageiro. Sem busca, aparecem os maiores valores em aberto. Quem abre pela linha do passageiro pula esta etapa.
2. Valor recebido, já preenchido com o que falta, com os atalhos Tudo, 1 dia e Metade; e a forma de pagamento: **Pix**, **Dinheiro** ou **Transferência**. "Trocar" volta para a busca.
- Mensagens sob o valor: "Quita a inscrição", "Ficará faltando R$ X", "Maior que o valor em aberto (R$ X)" e "Informe o valor". Nas duas últimas, Confirmar fica desabilitado.
- Ao confirmar, o modal fecha, os números são atualizados e aparece o toast "R$ X recebido de Nome".
- As três formas valem em todas as larguras. O **Cartão** do `SUOAC Dashboard Mobile.dc.html` não vale aqui.

**Estados**
- Lista finalizada ou prazo encerrado: faixa com o motivo e tela só de consulta. Registrar some, Cadastrar passageiro fica desabilitado e Relatório continua.
- Tudo pago, sem passageiros, carregando e erro (com "Tentar novamente").

**Pendências de backend**
- Guardar a forma de pagamento.
- Devolver a arrecadação por dia, para a curva, o ritmo e a projeção.
- Devolver a hora do registro do pagamento.
- Listar pendentes e parciais numa só consulta: o filtro `paymentStatus` aceita uma situação por vez.
- Aceitar pagamento até o prazo de pagamento: hoje a API recusa assim que as inscrições encerram.

**Remover um pagamento** não faz parte desta tela: fica na ficha do passageiro, na aba Passageiros (seção 16).

**No protótipo**
- Os nomes, os valores e a curva são ilustrativos.
- Os arquivos abrem fora do canvas do mesmo jeito que os da seção 13.

### 16. Remover pagamento na ficha do passageiro (SUC-97)
Origem: canvas "SUOAC Telas novas" do claude.ai, página "SUC-97 · Remover pagamento". Parte da aba Passageiros do redesign: a do `SUOAC Dashboard v3.dc.html` no desktop e a do `SUOAC Dashboard Mobile.dc.html` no celular e no tablet. Arquivos em `pagamentos-da-congregacao/`:
- `Remover-Pagamento-Desktop.dc.html`, `Remover-Pagamento-Celular.dc.html` e `Remover-Pagamento-Tablet.dc.html` — as bases, uma por largura. Aceitam os ajustes `tela` (`ficha`, `lista`, `remover`, `removendo`, `erro` ou `removido`), `estado` (`padrao`, `finalizada` ou `prazo-encerrado`), `papel` (`coordenador` ou `assistente`) e `tema` (`claro` ou `escuro`).
- Os outros arquivos só importam uma base com os ajustes fixos. Desktop: `-Confirmar`, `-Removido` (escuro) e `-Finalizada` (assistente). Celular: `-Confirmar`, `-Removendo` (escuro), `-Erro`, `-Removido` e `-Finalizada` (escuro). Tablet: `-Confirmar` (escuro).
- Capturas 56 a 59 (desktop), 60 a 65 (celular) e 66 e 67 (tablet).

**Ficha do passageiro**
- Desktop: a linha que se abre no v3, com Viagens, Pagamento e Ações. Celular: sheet. Tablet: painel ao lado da lista.
- O cartão de pagamento lista cada pagamento ("Pago em 04/10 · Pix", valor) com uma **lixeira**, e o que falta ("Em aberto até 19/10"). No celular e no tablet, esse histórico é acréscimo: o protótipo Mobile só mostrava o total.
- Nos papéis da congregação saem a coluna e o filtro de congregação, que o v3 ainda mostra: todos os passageiros são da mesma.

**Confirmação** (modal de 480px no desktop e no tablet, sheet no celular, no padrão do "Excluir ônibus?" do v3)
- Título "Remover pagamento de R$ X?", com o aviso de que o valor volta a ficar em aberto.
- Resumo: data e forma, situação antes e depois ("Pago → Parcial" ou "→ Pendente") e valor em aberto antes e depois.
- Ações: **Cancelar** e **Remover pagamento**, em `--suoac-color-critical`.

**Comportamento**
- Removendo: botões desabilitados e "Removendo…".
- Sucesso: volta para a ficha aberta, com os valores novos, e aparece o toast "Pagamento de R$ X removido". Se o passageiro volta a dever, "Registrar pagamento" reaparece.
- Falha: a confirmação continua aberta, com "Não foi possível remover. Verifique sua conexão e tente novamente."
- Lista finalizada ou prazo encerrado: a lixeira some, o cartão explica o motivo e as ações da ficha ficam desabilitadas.
- O Coordenador e o Assistente do arranjo de ônibus na congregação podem remover, como a API já permite. A tabela de permissões da seção 11 não cita essa ação.

**API:** `DELETE /payments/:id` já existe. A forma de pagamento no histórico depende da pendência da seção 15.

**No protótipo**
- Editar dados, Trocar poltrona, Remover inscrição, Registrar pagamento, Importar e Exportar só mostram um aviso.
- Os arquivos abrem fora do canvas do mesmo jeito que os da seção 13.

### 17. Ocupação dos ônibus e troca de poltrona (SUC-143)
Origem: canvas "SUOAC Telas novas" do claude.ai, página "SUC-143 · Ocupação e troca de poltrona". Completa a Visão geral (seção 1) e o embarque com os estados que faltavam. Parte do `SUOAC Dashboard v3.dc.html` no desktop e do `SUOAC Dashboard Mobile.dc.html` no celular e no tablet. Onde esta seção divergir deles, vale esta. Arquivos em `ocupacao-dos-onibus/`:
- `Ocupacao-Desktop.dc.html`, `Ocupacao-Celular.dc.html` e `Ocupacao-Tablet.dc.html` — as bases da Visão geral, uma por largura. Aceitam os ajustes `estado` (`sem-poltrona`, `sem-onibus` ou `em-dia`), `dias` (`1`, `2`, `3` ou `5`), `dia` (o dia aberto, a partir de 0), `tela` (`painel` ou `lista`) e `tema` (`claro` ou `escuro`).
- `Embarque-Desktop.dc.html`, `Embarque-Celular.dc.html` e `Embarque-Tablet.dc.html` — as bases do embarque. Aceitam `tela` (`planta`, `passageiro`, `escolher`, `confirmar`, `ocupada` ou `trocado`), `dia` (`com-vagas` ou `lotado`) e `tema`. No celular, também `aba` (`planta` ou `lista`).
- Os outros arquivos só importam uma base com os ajustes fixos. Ocupação, nas três larguras: `-Sem-Poltrona`, `-Lista`, `-Sem-Onibus`, `-1-Dia`, `-2-Dias` e `-Dia-Cancelado` (5 dias). Embarque, nas três larguras: `-Passageiro`, `-Escolher`, `-Confirmar`, `-Ocupada` e `-Trocado`; só no celular, `-Planta`, `-Lista` e `-Lotado`.
- Capturas 68 a 78 (desktop), 79 a 92 (celular) e 93 a 103 (tablet). As que terminam em `-escuro` estão no tema escuro.

**Ocupação do dia**
- **Com gente sem poltrona:** a aba do dia mostra "12 sem poltrona" ("12 sem lugar" no celular e no tablet) e o número grande passa a ser o de pessoas sem poltrona, em tom crítico. O aviso diz quantos ônibus a mais resolvem e traz **Adicionar ônibus** e **Ver passageiros**.
- **Lista "Sem poltrona"** (modal de 560px no desktop e no tablet, sheet no celular): por ordem de inscrição, com congregação e data. Explica que o lugar que vagar vai para quem se inscreveu primeiro e que, ao adicionar um ônibus, cada congregação é alocada junta.
- **Sem ônibus:** um painel ocupa o lugar das plantas, com quantos passageiros já estão inscritos no dia, quantos ônibus são precisos, no mínimo, e **Adicionar ônibus**. A ocupação média vira "—".
- **Dia cancelado:** continua nas abas, riscado, e abre um painel que explica que as poltronas foram liberadas. Não entra na ocupação média.

**Quantidade de dias**
- 1 dia: sem abas de dia; a data vai para o subtítulo do card.
- 2 ou mais: colunas iguais, com largura mínima de 132px no desktop e de 60px no celular e no tablet. Quando não couber, só a faixa de dias rola.
- Com 5 dias no celular, o texto "Faltam 14 dias" desce para baixo das datas.

**Precisa da sua atenção**
- Passageiros sem poltrona e nenhum ônibus cadastrado entram no topo, em tom crítico.
- **Enviar lembrete** aparece desativado, com "Em breve" (SUC-13).
- Sem pendências: "Tudo em dia", sem contador.

**Rastreamento:** no desktop, o card aparece com "Em breve" e sem ação. No celular e no tablet, fica de fora.

**Embarque**
- Desktop e tablet: planta deitada, ficha do passageiro escolhido e lista completa com busca e o filtro "Todos / Pagamento em aberto".
- Celular: tela cheia com as abas **Planta** e **Passageiros**, no lugar do sheet do protótipo, que só mostrava 10 nomes. Tocar numa poltrona ou num nome abre a ficha num sheet.
- A ficha traz **Registrar pagamento** (só para quem deve) e **Trocar poltrona**.
- **Exportar** aparece desativado, com "Em breve" (SUC-12). "Definir compartilhador" sai, porque depende do rastreamento.

**Trocar poltrona**
1. **Escolher:** as poltronas livres ganham destaque, a atual fica marcada e as ocupadas, apagadas. A lista de passageiros some. Uma faixa mostra os ônibus do mesmo dia com lugar livre.
2. **Confirmar:** na própria tela, com a poltrona de antes, a nova e o aviso de que a troca vale só para aquele dia. Ações **Escolher outra** e **Confirmar troca**.
3. **Troca feita:** a ficha continua aberta, com o número novo, e aparece o toast "Nome está na poltrona X do ônibus Y".
- Só vale para poltrona livre do mesmo dia, no mesmo ônibus ou em outro. Duas pessoas não trocam entre si.
- Se alguém ocupar a poltrona antes da confirmação: "A poltrona X acabou de ser ocupada". O passageiro continua onde estava, a planta é atualizada e dá para escolher outra.
- Com todos os ônibus do dia lotados, **Trocar poltrona** fica desativado e a ficha explica o motivo.

**API nova da Fatia 3:** cadastro de ônibus (SUC-144), alocação de poltronas (SUC-145), ocupação e passageiros por ônibus (SUC-146), ranking e pendências (SUC-147) e troca de poltrona (SUC-150).

**No protótipo**
- Os nomes e os números são ilustrativos.
- Adicionar ônibus, Registrar pagamento, Encerrar inscrições, Ver pendentes e Ver congregação não abrem nada.
- Os arquivos abrem fora do canvas do mesmo jeito que os da seção 13.

### 18. Passageiros: Cadastro geral, inscrição e importação (SUC-158)
Origem: canvas "SUOAC Telas novas" do claude.ai, páginas "SUC-158 · Cadastro de passageiros" e "SUC-158 · Passageiros do evento". Completa a aba Passageiros (seções 2 e 10) e o modal "Novo passageiro". Parte do `SUOAC Dashboard v3.dc.html` no desktop e do `SUOAC Dashboard Mobile.dc.html` no celular e no tablet. Onde esta seção divergir deles, vale esta. Arquivos em `passageiros/`:
- `Cadastro-Desktop.dc.html`, `Cadastro-Celular.dc.html` e `Cadastro-Tablet.dc.html` — as bases do Cadastro geral. Aceitam os ajustes `tela`, `papel` (`circuito` ou `congregacao`) e `tema` (`claro` ou `escuro`).
- `Passageiros-Desktop.dc.html`, `Passageiros-Celular.dc.html` e `Passageiros-Tablet.dc.html` — as bases dos inscritos do evento. Aceitam `tela`, `papel` (`circuito`, `congregacao` ou `assistente`), `estado` (`aberto`, `finalizada` ou `prazo-encerrado`) e `tema`.
- Os outros arquivos só importam uma base com os ajustes fixos. Os valores de `tela` estão em `data-props`, no fim de cada base. O tablet só tem arquivo próprio para os estados em que o layout muda; os demais abrem pela base.
- Capturas 104 a 149 (desktop), 150 a 193 (celular) e 194 a 208 (tablet). As que terminam em `-escuro` estão no tema escuro.

**Duas visões na mesma aba**
- A faixa do evento não muda. Um seletor ao lado do título, **Neste evento | Cadastro geral**, troca só o miolo e fica visível nas duas visões e em todos os estados.
- "Neste evento" tem os inscritos: pagamento, dias, ônibus e importação. "Cadastro geral" tem a pessoa e os eventos dela.
- Menu da conta e tela Mais também levam ao cadastro. Sem evento ativo, a faixa fica só com o topo, e são eles o caminho.
- "Ver inscrição" abre "Neste evento" com o nome já buscado. Busca sem resultado no evento oferece procurar no Cadastro geral.

**Cadastro geral**
- Editar nome, RG e telefone. A congregação não é editável e não há botão "Novo": a pessoa entra quando é inscrita.
- **Juntar cadastros:** ao corrigir para um RG de outra pessoa da mesma congregação, a tela pergunta se é a mesma. Ao confirmar, inscrições, pagamentos e poltronas passam para o cadastro certo. Se os dois estiverem no mesmo evento e ele ainda não terminou, é preciso remover uma das inscrições antes.
- **Excluir** é um botão só, com o resultado explicado antes: quem nunca foi inscrito é apagado; quem só tem eventos encerrados ou cancelados sai do cadastro, e o histórico fica; quem está em evento que ainda não terminou não pode ser excluído.
- RG inscrito no mesmo evento por outra congregação: o papel da congregação não vê qual é.

**Lista e ficha dos inscritos**
- Filtro novo **Sem poltrona**, com a contagem. Na linha, o dia sem lugar aparece como "Sem lugar".
- A ficha ganha telefone e observações. No isento, o cartão de pagamento mostra o motivo.
- **Trocar poltrona** e "Escolher lugar" só aparecem para os papéis do circuito.
- Sem inscritos: ações **Importar lista** e **Cadastrar passageiro**.
- **Lista finalizada:** só consulta, com o aviso de quem reabre. **Prazo de inscrição encerrado:** a congregação não altera inscrições, mas ainda registra pagamentos.

**Cadastrar e editar inscrição**
- O cadastro ganha telefone, observações e a situação **Isento**, com motivo obrigatório.
- A edição separa "Neste evento" (dias, cobrança e observações) de "Cadastro da pessoa" (nome, RG e telefone, que valem para todos os eventos). No celular, abre em tela cheia.
- **Tirar um dia** é recusado quando o valor já pago passa do novo total. A mensagem pede para remover antes um pagamento.
- **Isentar ou voltar a cobrar** é possível depois da inscrição, só para quem não tem pagamento.
- **Remover inscrição** com pagamento não é permitido: a janela lista os pagamentos e leva até eles.

**Pagamento em lote**
- Só **Registrar pagamento**, que quita o saldo de cada um. "Mover de ônibus" (SUC-11) e "Exportar" (SUC-12) saem da barra de seleção do protótipo.
- A confirmação mostra o total, cada pessoa com o seu saldo e a forma de pagamento. Pagos e isentos ficam de fora, com aviso.
- No celular e no tablet, a seleção começa pelo menu "…".
- **Em aberto (SUC-167):** o desenho mostra resultado parcial ("4 de 5 pagamentos registrados") e não tem a data do pagamento. O SUC-167 propõe tudo ou nada, com data. Não implemente o resultado parcial antes da decisão.

**Importar lista**
1. **Arquivo:** `.xlsx` ou `.csv`, com as colunas Nome e RG e até 500 linhas. O `.xls` que o protótipo citava não vale. Erros desenhados: arquivo que não é planilha, sem as colunas, vazio e grande demais.
2. **Conferência:** congregação (só para o circuito), dias para todos e cada linha com a situação. RG incompleto e nome faltando são corrigidos na própria linha ou ficam de fora. Já inscrito e RG repetido são ignorados. Já cadastrado mantém o nome do cadastro.
- **Faltar lugar avisa e não bloqueia**, ao contrário do protótipo.
- É tudo ou nada: se falhar, ninguém é inscrito e a conferência continua como estava.
- Depois de importar, a lista abre pelos inscritos recentemente.

**API nova da Fatia 4:** cadastro geral (SUC-169), mudança de isenção e recusa ao tirar um dia já pago (SUC-164), além dos cards SUC-160 a SUC-162 e SUC-167.

**No protótipo**
- Os nomes e os números são ilustrativos, e R$ 40 por dia também: vale o valor do evento.
- Exportar, Baixar modelo, Ver no ônibus, Trocar poltrona e Registrar pagamento de uma pessoa não abrem nada ou só mostram um aviso.
- As duas famílias são arquivos separados: em `Passageiros-*`, o seletor não leva ao Cadastro geral.
- Os arquivos abrem fora do canvas do mesmo jeito que os da seção 13.
