import { Skeleton } from "suoac-front";

export const Formas = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-3)", width: 420 }}>
    <Skeleton width="9rem" height="var(--suoac-event-pill-height)" borderRadius="var(--suoac-radius-pill)" />
    <Skeleton width="100%" height="2.5rem" />
    <Skeleton width="75%" height="1rem" />
    <Skeleton width="100%" height="5.5rem" borderRadius="var(--suoac-radius-lg)" />
  </div>
);

export const ItemDeLista = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-4)", width: 420 }}>
    {[0, 1, 2].map((key) => (
      <div key={key} style={{ display: "flex", alignItems: "center", gap: "var(--suoac-space-3)" }}>
        <Skeleton width={40} height={40} borderRadius="50%" />
        <div style={{ display: "grid", gap: "var(--suoac-space-2)", flex: 1 }}>
          <Skeleton width="60%" height="0.875rem" />
          <Skeleton width="35%" height="0.75rem" />
        </div>
        <Skeleton width="4.5rem" height="1.5rem" borderRadius="var(--suoac-radius-pill)" />
      </div>
    ))}
  </div>
);
