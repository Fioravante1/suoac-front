import { ThemeToggle } from "suoac-front";

export const Padrao = () => <ThemeToggle />;

export const NoCabecalho = () => (
  <header
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      width: 420,
      padding: "var(--suoac-space-3) var(--suoac-space-4)",
      borderRadius: "var(--suoac-radius-lg)",
      background: "var(--suoac-color-surface)",
      border: "1px solid var(--suoac-color-border)",
    }}
  >
    <span
      style={{ fontWeight: 700, fontSize: "var(--suoac-font-size-item)", color: "var(--suoac-color-text-primary)" }}
    >
      SUOAC
    </span>
    <ThemeToggle />
  </header>
);
