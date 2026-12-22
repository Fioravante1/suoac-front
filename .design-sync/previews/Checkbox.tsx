import { Checkbox } from "suoac-front";

export const Padrao = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-4)", width: 380 }}>
    <Checkbox label="Enviar aviso às congregações ao publicar" />
    <Checkbox label="Lembrar deste dispositivo" defaultChecked />
  </div>
);

export const TermosDeUso = () => (
  <div style={{ width: 380 }}>
    <Checkbox
      label={
        <span>
          Li e aceito os{" "}
          <a
            href="#termos"
            style={{ color: "var(--suoac-color-primary)", fontWeight: 600, textDecoration: "underline" }}
          >
            termos de uso
          </a>{" "}
          e a{" "}
          <a
            href="#privacidade"
            style={{ color: "var(--suoac-color-primary)", fontWeight: 600, textDecoration: "underline" }}
          >
            política de privacidade
          </a>
        </span>
      }
    />
  </div>
);

export const Desabilitado = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-4)", width: 380 }}>
    <Checkbox label="Todas as congregações participam" defaultChecked disabled />
    <Checkbox label="Exigir comprovante de pagamento" disabled />
  </div>
);
