# Como construir com o SUOAC

O SUOAC é o painel em que coordenadores organizam eventos, ônibus, passageiros e pagamentos de
assembleias e congressos. A interface é operacional: usada com pressa, no celular e no desktop.
Escreva toda a interface em português do Brasil, com acentos.

## Montagem

Envolva a árvore inteira em `ThemeProvider` e, dentro dele, `ToastProvider`:

```jsx
const { ThemeProvider, ToastProvider } = window.SUOAC;
<ThemeProvider initialPreference={null}>
  <ToastProvider>{app}</ToastProvider>
</ThemeProvider>;
```

- Sem `ThemeProvider`, `ThemeToggle` e `useTheme()` lançam erro. Sem `ToastProvider`, `useToast()` não
  mostra nada, e o erro não aparece.
- O tema claro é o padrão. Para o escuro, use `document.documentElement.dataset.theme = "dark"` ou o
  `ThemeToggle`. Confira todo desenho nos dois temas: os tokens trocam sozinhos, cores literais não.
- A fonte Geist já vem em `components/bundle.css`.

## Estilo: tokens `var(--suoac-*)`, sem classes utilitárias

Os componentes trazem o próprio estilo. O layout em volta deles (grades, pilhas, cartões da tela)
usa `style` ou CSS próprio, sempre com tokens; nunca escreva hex, px de espaçamento ou sombra soltos.

- Fundo e superfícies: `--suoac-color-background` (página), `--suoac-color-surface` (cards, modais,
  campos), `--suoac-color-surface-muted`.
- Texto e borda: `--suoac-color-text-primary`, `--suoac-color-text-secondary`, `--suoac-color-border`,
  `--suoac-color-border-strong`.
- Marca: `--suoac-color-primary`, `--suoac-color-on-primary` (texto sobre o primary),
  `--suoac-color-primary-light`, `--suoac-color-navy`.
- Significado: `--suoac-color-success` (pago, ativo), `--suoac-color-attention` (parcial, prazo),
  `--suoac-color-critical` (erro, pendente), `--suoac-color-info` (isento, link); fundos
  `--suoac-color-success-soft`, `--suoac-color-attention-soft`, `--suoac-color-critical-soft`,
  `--suoac-color-info-soft`, `--suoac-color-neutral-soft`.
- Espaço (4 a 48px): `--suoac-space-1`, `--suoac-space-2`, `--suoac-space-3`, `--suoac-space-4`,
  `--suoac-space-5`, `--suoac-space-6`, `--suoac-space-8`, `--suoac-space-10`, `--suoac-space-12`.
- Raio: `--suoac-radius-xs`, `--suoac-radius-sm`, `--suoac-radius-md`, `--suoac-radius-control`,
  `--suoac-radius-lg`, `--suoac-radius-xl` (cards), `--suoac-radius-modal`, `--suoac-radius-pill`.
- Sombra: `--suoac-shadow-sm` (cards), `--suoac-shadow-md`, `--suoac-shadow-lg`, `--suoac-shadow-modal`.
- Tipo: `--suoac-font-size-h1` (32px), `--suoac-font-size-h2`, `--suoac-font-size-h3`,
  `--suoac-font-size-body`, `--suoac-font-size-small`, `--suoac-font-size-label`,
  `--suoac-font-size-caption`; pesos `--suoac-font-weight-regular`, `--suoac-font-weight-medium`,
  `--suoac-font-weight-semibold`, `--suoac-font-weight-bold`.

Cor sempre comunica significado, e nunca sozinha: selos e avisos levam o rótulo escrito.

## Que componente usar

- Formulário: `TextFieldNext`, `PasswordFieldNext` (com `PasswordStrengthMeter` para senha nova),
  `PhoneFieldNext`, `Checkbox`, `Button` (`variant`: primary, secondary, ghost, destructive).
- Diálogo: `ModalNext`. Exclusão e ações irreversíveis pedem confirmação com botão `destructive`.
- Retorno: `useToast()` (`success`, `info`, `warning`, `error`; `{ action: { label, onClick } }`),
  `Skeleton` no formato do conteúdo que carrega, `Spinner` só dentro do botão que envia,
  `LoadingOverlay`, `ErrorState` (sempre com ação de tentar de novo), `EmptyState` (ícone, frase e
  a ação que cria o primeiro item).
- `Badge`, `Card`, `InfoCard`, `Select`, `Pagination`, `Tooltip`, `DataTable`, `ActionMenu`,
  `ConfirmDialog`, `PageHeader` e os `Skeleton*` prontos funcionam, mas ainda têm o visual da versão
  anterior do app. Quando houver equivalente na lista acima, prefira o da lista.

## Ícones

`window.SUOAC` traz os ícones Lucide que o app usa, e só eles: `AlertCircle`, `AlertTriangle`, `ArrowLeft`, `ArrowRight`, `Ban`, `Banknote`, `Bell`, `Building2`, `Bus`, `Calendar`, `CalendarCheck`, `CalendarDays`, `CalendarPlus`, `CalendarX`, `Check`, `CheckCircle`, `CheckCircle2`, `ChevronDown`, `ChevronLeft`, `ChevronRight`, `CircleAlert`, `ClipboardList`, `Clock`, `DollarSign`, `Download`, `Eye`, `EyeOff`, `FileText`, `House`, `Info`, `KeyRound`, `Landmark`, `LayoutDashboard`, `LayoutGrid`, `Link2Off`, `Loader2`, `Lock`, `LockKeyhole`, `LogOut`, `Mail`, `MailCheck`, `MapPin`, `MonitorSmartphone`, `Moon`, `MoreVertical`, `PenLine`, `Pencil`, `Phone`, `Plus`, `Receipt`, `RefreshCw`, `Route`, `Search`, `Send`, `Settings`, `Shield`, `ShieldCheck`, `Sun`, `Trash2`, `User`, `UserCheck`, `UserPlus`, `UserRound`, `UserX`, `Users`, `Wallet`, `WifiOff`, `X`, `XCircle`.
Em botões e campos, use `size={18}` e `strokeWidth={1.8}`, com `aria-hidden` quando há texto ao lado.
Sem emoji na interface.

## Onde está a verdade

Antes de estilizar, leia `components/bundle.css` e `tokens.css` (valores nos dois temas em
`tokens.json`). Props de cada componente: `components/index.d.ts`. Uso com exemplos reais:
`components/<Nome>/README.md`.

## Exemplo

```jsx
const { Button, TextFieldNext, useToast, Mail, Plus } = window.SUOAC;

function ConvidarCoordenador() {
  const toast = useToast();
  return (
    <section
      style={{
        display: "grid",
        gap: "var(--suoac-space-4)",
        padding: "var(--suoac-space-6)",
        background: "var(--suoac-color-surface)",
        border: "1px solid var(--suoac-color-border)",
        borderRadius: "var(--suoac-radius-xl)",
        boxShadow: "var(--suoac-shadow-sm)",
      }}
    >
      <h3 style={{ fontSize: "var(--suoac-font-size-h3)", color: "var(--suoac-color-text-primary)" }}>
        Convidar coordenador
      </h3>
      <TextFieldNext
        label="E-mail"
        type="email"
        placeholder="seu@email.com"
        icon={<Mail size={18} strokeWidth={1.8} />}
      />
      <Button onClick={() => toast.success("Convite enviado.")}>
        <Plus size={18} strokeWidth={2} aria-hidden />
        Enviar convite
      </Button>
    </section>
  );
}
```
