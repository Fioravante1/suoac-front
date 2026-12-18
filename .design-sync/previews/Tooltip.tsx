import { Badge, Button, Tooltip } from "suoac-front";

// Só na prévia: o balão do Tooltip abre no hover, que uma captura parada não tem. Esta regra o deixa
// aberto no cartão. No app, ele continua aparecendo só no hover.
const forceOpen = document.createElement("style");
forceOpen.textContent = "span[data-tooltip]::after { opacity: 1; transform: translateY(0); }";
document.head.appendChild(forceOpen);

export const EmBotaoDesabilitado = () => (
  <div style={{ display: "flex", alignItems: "center", gap: "var(--suoac-space-6)", paddingTop: 44, paddingLeft: 120 }}>
    <Tooltip content="Selecione uma congregação para cadastrar">
      <Button disabled>+ Novo passageiro</Button>
    </Tooltip>
  </div>
);

export const EmStatusDePagamento = () => (
  <div style={{ display: "flex", alignItems: "center", paddingTop: 44, paddingLeft: 120 }}>
    <Tooltip content="Pago R$ 40,00 de R$ 85,00">
      <Badge variant="attention">Parcial</Badge>
    </Tooltip>
  </div>
);
