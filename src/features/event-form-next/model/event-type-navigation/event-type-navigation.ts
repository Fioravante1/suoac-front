import type { EventType } from "@/entities/event";

const ARROW_STEPS: Readonly<Record<string, number | undefined>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Se a tecla é uma que o grupo de opções trata: as setas, Home e End. */
export function isTypeNavigationKey(key: string): boolean {
  return ARROW_STEPS[key] !== undefined || key === "Home" || key === "End";
}

/**
 * Para onde a tecla leva a escolha no grupo de tipos, dando a volta nas pontas. As opções em
 * `skipped` são puladas: trocar para elas descartaria o que a pessoa preencheu (a assembleia
 * corta os dias para um), e o teclado passa por elas sem querer. O clique segue podendo escolhê-las.
 * `null` quando não há para onde ir.
 */
export function resolveTypeNavigation(
  types: readonly EventType[],
  current: EventType,
  key: string,
  skipped: readonly EventType[] = [],
): EventType | null {
  const isSafe = (type: EventType) => !skipped.includes(type);

  if (key === "Home") return types.find(isSafe) ?? null;
  if (key === "End") return types.findLast(isSafe) ?? null;

  const step = ARROW_STEPS[key];
  const from = types.indexOf(current);

  if (step === undefined || from < 0) return null;

  const candidates = Array.from({ length: types.length - 1 }, (_, offset) => {
    const distance = (offset + 1) * step;

    return types[(((from + distance) % types.length) + types.length) % types.length];
  });

  return candidates.find(isSafe) ?? null;
}
