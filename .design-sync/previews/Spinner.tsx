import { Spinner } from "suoac-front";

export const Tamanhos = () => (
  <div style={{ display: "flex", alignItems: "center", gap: "var(--suoac-space-6)" }}>
    <Spinner size="small" />
    <Spinner size="medium" />
    <Spinner size="large" />
  </div>
);

export const EmLinha = () => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: "var(--suoac-space-2)",
      color: "var(--suoac-color-text-secondary)",
      fontSize: "var(--suoac-font-size-small)",
    }}
  >
    <Spinner size="small" />
    Salvando alterações…
  </div>
);
