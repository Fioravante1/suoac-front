import { LoadingOverlay } from "suoac-front";

export const Saindo = () => (
  <>
    <div style={{ display: "grid", gap: "var(--suoac-space-3)", padding: "var(--suoac-space-6)" }}>
      <h2 style={{ fontSize: "var(--suoac-font-size-h3)", color: "var(--suoac-color-text-primary)" }}>
        Assembleia de Circuito 2027
      </h2>
      <p style={{ color: "var(--suoac-color-text-secondary)" }}>
        142 passageiros inscritos em 3 ônibus · inscrições abertas até 28/03/2027
      </p>
    </div>
    <LoadingOverlay open label="Saindo..." />
  </>
);

export const SemRotulo = () => (
  <>
    <div style={{ padding: "var(--suoac-space-6)", color: "var(--suoac-color-text-secondary)" }}>
      Atualizando a lista de passageiros
    </div>
    <LoadingOverlay open />
  </>
);
