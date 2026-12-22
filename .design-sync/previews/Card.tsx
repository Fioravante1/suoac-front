import { Wallet } from "lucide-react";
import { Card } from "suoac-front";

export const ComTituloETexto = () => (
  <Card style={{ maxWidth: 380 }}>
    <h3 style={{ fontSize: "var(--suoac-font-size-h3)", color: "var(--suoac-color-text-primary)" }}>Ônibus 2</h3>
    <p style={{ marginTop: "var(--suoac-space-2)", color: "var(--suoac-color-text-secondary)" }}>
      46 poltronas · saída às 6h30 da Congregação Jardim Proença
    </p>
  </Card>
);

export const Indicador = () => (
  <Card style={{ maxWidth: 280, display: "flex", alignItems: "center", gap: "var(--suoac-space-3)" }}>
    <span
      style={{
        display: "grid",
        placeItems: "center",
        width: 40,
        height: 40,
        borderRadius: "var(--suoac-radius-md)",
        background: "var(--suoac-color-primary-light)",
        color: "var(--suoac-color-primary)",
      }}
    >
      <Wallet size={18} />
    </span>
    <span style={{ display: "grid" }}>
      <strong style={{ fontSize: "var(--suoac-font-size-h3)", color: "var(--suoac-color-text-primary)" }}>
        R$ 12.070,00
      </strong>
      <span style={{ fontSize: "var(--suoac-font-size-small)", color: "var(--suoac-color-text-secondary)" }}>
        Valor esperado
      </span>
    </span>
  </Card>
);
