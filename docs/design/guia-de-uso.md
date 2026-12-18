SUOAC é o Sistema Unificado de Ônibus para Assembleias e Congressos: o painel em que o Coordenador do arranjo de ônibus no circuito e os coordenadores das congregações organizam eventos, ônibus, passageiros, pagamentos e listas de embarque. Tagline oficial: **Coordenação inteligente para o arranjo de ônibus.**

A interface é operacional: usada com pressa, no celular e no desktop, por voluntários. Cada tela deve transmitir organização, confiança e clareza, com poucos cliques e pouca digitação. Referências de tom visual: Material 3, Linear, Stripe, Notion.

Os nomes de token são os mesmos do código (`app/globals.css` do `suoac-front`), então um desenho feito aqui se traduz direto em `var(--suoac-…)`.

## Conteúdo e texto

- Escreva em português do Brasil, com acentuação completa, frases curtas e voz ativa. Trate o usuário por "você".
- **Privilégios por extenso.** Nunca escreva "coordenador" sozinho: existe também o coordenador do corpo de anciãos. Use "Coordenador do arranjo de ônibus no circuito" ou "Coordenador do arranjo de ônibus na congregação". Em espaço estreito, "Coord. do arranjo".
- Botões dizem exatamente o que fazem: "Cadastrar passageiro", "Encerrar inscrições", "Salvar alterações". A confirmação repete o verbo ("Inscrições encerradas").
- Mensagens de erro explicam o que aconteceu e como resolver, sem código técnico: "Não foi possível salvar. Verifique sua conexão e tente novamente." Sempre com um caminho de saída (tentar de novo, voltar).
- Estado vazio orienta: ícone, uma frase sobre o que aparece ali e a ação que cria o primeiro item ("Cadastrar primeiro ônibus"). Nunca só "Nenhum resultado".
- Sem emoji na interface. Números de contagem e valores usam `font-variant-numeric: tabular-nums`.
- Exemplos reais de conteúdo: "Assembleia de Circuito 2027", "Circuito SP-17", "Congregação Jardim Paulista", "46 lugares · 38 ocupados", "Faltam 12 dias".

## Cor

- Fundo da página em `suoac-color-background`; cards, modais, menus e campos em `suoac-color-surface`. Áreas rebaixadas dentro de um card, hover de botão ghost e trilhos de barra em `suoac-color-surface-muted`.
- Texto principal em `suoac-color-text-primary`, de apoio em `suoac-color-text-secondary`. Bordas em `suoac-color-border`; contorno de botão secundário e campo em hover em `suoac-color-border-strong`.
- Ação principal em `suoac-color-primary` com texto em `suoac-color-on-primary` (nunca branco literal: no tema escuro o verde é claro e o texto fica escuro). Hover em `suoac-color-primary-dark`.
- O azul-marinho `suoac-color-navy` é a cor da marca no painel: faixa do evento no desktop, topo do celular e resumo do evento. Sobre ele, use só os tokens `suoac-color-on-navy-*`, que são iguais nos dois temas. Nas telas de acesso e no convite, a metade da marca usa `suoac-color-brand-panel` e os tokens `suoac-color-brand-panel-*`.
- Cor sempre comunica significado, nunca decora:
  - verde (`suoac-color-success`): sucesso, ativo, pago;
  - amarelo (`suoac-color-attention`): atenção, parcial, prazo próximo;
  - vermelho (`suoac-color-critical`): erro, pendência, lotado, ação destrutiva;
  - azul (`suoac-color-info`): informação, link, isento.
- Selos e avisos usam o fundo `-soft` da cor (`suoac-color-success-soft`, `suoac-color-attention-soft`, `suoac-color-critical-soft`, `suoac-color-info-soft`, `suoac-color-neutral-soft`) e sempre trazem o rótulo escrito, além da cor.
- Status do evento: `suoac-color-event-open` (aberto), `suoac-color-event-closed` (inscrições encerradas), `suoac-color-event-finished` (finalizado) e `suoac-color-event-draft` (rascunho). Status de pagamento: `suoac-color-payment-paid`, `suoac-color-payment-partial`, `suoac-color-payment-pending` e `suoac-color-payment-exempt`.
- Alguns pares do tema claro ficam abaixo de 4,5:1 quando usados como texto pequeno: `suoac-color-critical` sobre `suoac-color-critical-soft` (3,83:1), `suoac-color-info` sobre `suoac-color-info-soft` (3,97:1) e `suoac-color-success` sobre `suoac-color-success-soft` (3,06:1). As notas de cada token dizem qual texto usar no lugar.

## Temas claro e escuro

Os dois temas são finais e todo desenho é conferido nos dois. Cada token de cor e de sombra tem par escuro; os tokens `on-navy` e `brand-panel` são iguais nos dois. No escuro, o verde clareia (`#4fb393`), os fundos ficam verde-acinzentados quase pretos e as sombras viram preto translúcido. A troca de tema anima fundo e texto em `suoac-motion-theme`.

## Tipografia

- Uma família só: **Geist**, pesos 400, 500, 600 e 700, servida pelo Google Fonts (`family=Geist:wght@400;500;600;700`). O documento de identidade antigo cita Inter; o handoff e o código usam Geist, e Inter fica só como fonte de reserva.
- Hierarquia: `h1` 32px/700 para título de página, `h2` 24px/700 para modal e aba, `h3` 20px/600 para card, `body` 16px/400 para corpo, `small` 14px para listas e tabelas, `label` 13px/600 para rótulos de campo, `caption` 12px para textos auxiliares.
- Cabeçalho de seção em `caption`, caixa alta, com 0.04em de espaçamento e cor `suoac-color-text-secondary`.
- Títulos grandes fecham o espaçamento entre letras (−0.01em a −0.025em). O título do resumo do evento usa `event-title` (36px/600).
- Campos de formulário usam 16px para não disparar o zoom automático do iOS.

## Espaço, raio e sombra

- Escala de espaçamento: 4, 8, 12, 16, 20, 24, 32, 40 e 48px (`suoac-space-1` a `suoac-space-12`). Espaço generoso: nunca comprima o conteúdo.
- Padding de card em `suoac-card-padding` (24px); padding horizontal da página no desktop em `suoac-space-10` (40px); margem lateral mínima no celular em `suoac-space-4`.
- O sistema é feito de cards: fundo `suoac-color-surface`, raio `suoac-radius-xl` (20px), sombra `suoac-shadow-sm`, borda `suoac-color-border`. Prefira cards a tabelas cruas quando o conteúdo permitir.
- Raios: `suoac-radius-xs` (6px) em caixas de seleção, `suoac-radius-md` (12px) em botões e campos padrão, `suoac-radius-control` (14px) em campos e botões altos, `suoac-radius-lg` (16px) em menus suspensos, `suoac-radius-modal` (22px) em modais do desktop, `suoac-radius-sheet` (24px) em sheets do celular, `suoac-radius-pill` em chips e pílulas.
- Sombras: `suoac-shadow-sm` em cards, `suoac-shadow-dropdown` e `suoac-shadow-menu` em menus, `suoac-shadow-modal` em modais, `suoac-shadow-sheet` em sheets, `suoac-shadow-button-primary` no botão principal.

## Componentes

- **Botões.** Principal: fundo `suoac-color-primary`, texto `suoac-color-on-primary` 16px/600, altura `suoac-button-height` (44px), raio `suoac-radius-md`, sombra `suoac-shadow-button-primary`, hover `suoac-color-primary-dark`. Secundário: fundo `suoac-color-surface`, borda `suoac-color-border-strong`, texto `suoac-color-text-primary`. Ghost: sem fundo, hover `suoac-color-surface-muted`. Destrutivo: fundo `suoac-color-critical`, texto `suoac-color-on-critical`, hover `suoac-color-critical-dark`. Texto sobre essas cores nunca é branco literal: no tema escuro, o verde e o vermelho são claros e pedem texto escuro. Pequeno: `suoac-button-height-sm`. Nas telas de acesso, o principal tem `suoac-button-height-lg` (54px) e `suoac-shadow-button-primary-strong`.
- **Campos.** Altura `suoac-input-height` (48px; 50px nas telas de acesso), raio `suoac-radius-control`, borda `suoac-color-border`, fundo `suoac-color-surface`, rótulo em `label` acima. Foco: borda `suoac-color-primary` mais `suoac-shadow-focus-ring`. Erro: borda e mensagem em `suoac-color-critical`, logo abaixo do campo, validando enquanto a pessoa digita.
- **Selos e chips.** Pílula com raio `suoac-radius-pill`, fundo `-soft` da cor de status, ponto de 8px na cor cheia e rótulo escrito.
- **Modais.** Sempre centrais, nunca laterais. Fundo `suoac-color-modal-scrim` com desfoque `suoac-overlay-blur`, raio `suoac-radius-modal`, sombra `suoac-shadow-modal`, padding de 22 a 28px. No celular e no tablet viram sheet que sobe da borda inferior (`suoac-radius-sheet`, `suoac-color-sheet-scrim`).
- **Confirmação destrutiva.** Excluir e encerrar pedem confirmação num modal que descreve a consequência ("Encerrar inscrições agora?") e usa o botão destrutivo.
- **Toast.** No código atual o toast aparece no topo: centralizado no celular e à direita a partir de 768px. O handoff do redesign o desenha embaixo, no centro; a mudança está pendente de decisão. Sombra `suoac-shadow-lg`, some sozinho. Erro de formulário fica no próprio formulário, não em toast.
- **Carregamento.** Skeleton no formato do conteúdo para páginas, listas e tabelas; spinner só dentro do botão que está enviando.
- **Faixa do evento (desktop).** Altura `suoac-strip-height` (68px), fundo `suoac-color-navy`, padding horizontal 40px: marca (34px, raio `suoac-radius-brand-mark`), divisor `suoac-color-on-navy-divider`, seletor de evento (`suoac-strip-control-height`), espaço, busca, notificações, troca de tema e avatar (`suoac-avatar-size`).
- **Navegação no celular e no tablet.** Topo de `suoac-mobile-header-height` em vidro (`suoac-color-glass`), navegação inferior com itens de `suoac-bottom-nav-item-height` e botão "+" central de `suoac-fab-size` com `suoac-shadow-fab`. No tablet, a navegação é uma pílula flutuante de até `suoac-floating-nav-max-width` com `suoac-shadow-floating-nav`.

## Layout e larguras

- Toda tela nasce em três larguras: celular abaixo de 760px (`suoac-breakpoint-tablet`), tablet de 760 a 1279px e desktop do painel a partir de 1280px (`suoac-breakpoint-panel-desktop`). As telas de acesso dividem o layout a partir de 1024px (`suoac-breakpoint-desktop`).
- No celular, o conteúdo vai até `suoac-layout-compact-max-width` (440px), centralizado. No desktop, até `suoac-layout-content-max-width` (1200px).
- Alvos de toque de pelo menos 44×44px em tela de toque.
- Camadas: menus em `suoac-z-dropdown`, modais em `suoac-z-modal`, menu dentro de modal em `suoac-z-modal-dropdown`, toast em `suoac-z-toast`.

## Movimento

- Curva padrão `suoac-motion-ease-standard` em entradas, saídas e mudanças de estado; `suoac-motion-ease-overshoot` só em confirmações (toast, visto).
- Menus e popovers entram subindo 10px e aparecendo em `suoac-motion-duration-base`. Modais sobem 16px e crescem de 97% em `suoac-motion-duration-medium`. Troca de tela ou de etapa desliza da direita.
- Listas entram escalonadas, `suoac-motion-stagger-step` por item, com teto de `suoac-motion-stagger-max`. Barras crescem da esquerda; poltronas do ônibus crescem de 60%.
- Com movimento reduzido no sistema, as durações caem a 1ms e o escalonamento a zero: tudo aparece já no estado final.

## Iconografia

- Lucide, estilo outline, traço de 1.8 a 2.2 e tamanho de 15 a 18px. Ícone sempre acompanha texto ou tem rótulo acessível; nunca decora sem significado.
- Use ícones em botões de ação, cabeçalhos de card, estados vazios, itens de navegação e selos de status.

## Marca

- `assets/Logos/logo-mark.png`: a marca colorida (ônibus com rotas em navy, azul e verde), para fundos claros.
- `assets/Logos/logo-mark-dark.png`: a versão branca, para o navy da faixa do evento e do painel da marca.
- Sem logotipo em texto: o nome "SUOAC" se escreve em Geist 700 ao lado da marca, com 0.05em de espaçamento.

## Não sincronizado

- **Animações.** Os `@keyframes` (`suoac-rise`, `suoac-swap`, `suoac-modal-in`, `suoac-sheet-in`, `suoac-pop`, `suoac-grow`, `suoac-seat`, `suoac-draw`, `suoac-shake`, `suoac-spin` e outros) e os tokens `--suoac-animation-*` ficam no código; a seção Movimento descreve o comportamento.
- **Fonte.** Geist vem do Google Fonts, sem arquivo próprio aqui.
- **Tema "sistema".** No código, o escuro só vale por escolha explícita (`data-theme="dark"`, ou `data-theme="system"` com o sistema operacional em escuro); aqui os temas são só claro e escuro.
