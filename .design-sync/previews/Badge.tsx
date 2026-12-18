import { Badge } from "suoac-front";

export const StatusDePagamento = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--suoac-space-2)" }}>
    <Badge variant="critical">Pendente</Badge>
    <Badge variant="attention">Parcial</Badge>
    <Badge variant="success">Pago</Badge>
    <Badge variant="info">Isento</Badge>
    <Badge variant="neutral">Rascunho</Badge>
  </div>
);
