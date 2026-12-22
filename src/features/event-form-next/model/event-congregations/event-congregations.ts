import type { Congregation } from "@/entities/congregation";

/** Normaliza texto para busca sem diferença de acento ou caixa. */
export function normalizeCongregationSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Filtra congregações por nome, código ou cidade, sem diferença de acento. */
export function filterCongregations(congregations: readonly Congregation[], query: string): Congregation[] {
  const term = normalizeCongregationSearch(query.trim());

  if (!term) return [...congregations];

  return congregations.filter((congregation) => {
    const haystack = `${congregation.name} ${congregation.code} ${congregation.city ?? ""}`;
    return normalizeCongregationSearch(haystack).includes(term);
  });
}

/** Metadado da linha no seletor: "Cód. 31245 · Campinas" (ou só "Cód. 31245" sem cidade). */
export function formatCongregationMeta(congregation: Pick<Congregation, "code" | "city">): string {
  const city = congregation.city?.trim();
  return city ? `Cód. ${congregation.code} · ${city}` : `Cód. ${congregation.code}`;
}

/** Rótulo de inscritos no selo de cadeado: "1 inscrito" / "38 inscritos". */
export function formatEnrolledBadge(count: number): string {
  return `${count} ${count === 1 ? "inscrito" : "inscritos"}`;
}

/** Contagem na barra do seletor (desktop, sheet e modal tablet). */
export function formatSelectionCount(selectedCount: number, totalCount: number): string {
  if (selectedCount === 0) return "Nenhuma marcada";
  if (totalCount > 0 && selectedCount === totalCount) {
    return totalCount === 1 ? "A única marcada" : `As ${totalCount} marcadas`;
  }

  return `${selectedCount} de ${totalCount} participam`;
}

/** Contagem na linha de resumo do celular e do tablet ("22 de 24 participam" / "As 24 participam"). */
export function formatCommittedCount(selectedCount: number, totalCount: number): string {
  if (selectedCount === 0) return "Nenhuma marcada";
  if (totalCount > 0 && selectedCount === totalCount) {
    return totalCount === 1 ? "A única participa" : `As ${totalCount} participam`;
  }

  return `${selectedCount} de ${totalCount} participam`;
}

/** Aviso âmbar quando há congregações travadas por já terem passageiros inscritos. */
export function formatLockedCongregationsNote(lockedCount: number, compact = false): string {
  if (lockedCount === 1) {
    return compact
      ? "1 congregação tem passageiros inscritos e não pode sair. Para tirar uma delas, cancele antes as inscrições."
      : "1 congregação já tem passageiros inscritos e não pode sair do evento. Para tirar uma delas, cancele antes as inscrições.";
  }

  return compact
    ? `${lockedCount} congregações têm passageiros inscritos e não podem sair. Para tirar uma delas, cancele antes as inscrições.`
    : `${lockedCount} congregações já têm passageiros inscritos e não podem sair do evento. Para tirar uma delas, cancele antes as inscrições.`;
}

function formatAllAudienceLabel(totalCount: number): string {
  if (totalCount <= 0) return "Visível para todas as congregações";

  return totalCount === 1
    ? "Visível para a única congregação do circuito"
    : `Visível para todas as ${totalCount} congregações`;
}

/** Linha de visibilidade da prévia navy. */
export function formatAudienceLabel(allCongregations: boolean, selectedCount: number, totalCount: number): string {
  if (allCongregations) return formatAllAudienceLabel(totalCount);
  if (selectedCount === 0) return "Nenhuma congregação vai ver o evento";
  if (totalCount === 1) return "Visível para 1 de 1 congregação";
  if (totalCount > 1) return `Visível para ${selectedCount} de ${totalCount} congregações`;

  return selectedCount === 1 ? "Visível para 1 congregação" : `Visível para ${selectedCount} congregações`;
}

/** Mantém apenas IDs presentes na lista ativa carregada, preservando tudo antes do carregamento. */
export function filterActiveCongregationIds(ids: readonly string[], congregations: readonly Congregation[]): string[] {
  if (congregations.length === 0) return sortCongregationIds(ids);

  const activeIds = new Set(congregations.map((item) => item.id));
  return sortCongregationIds(ids.filter((id) => activeIds.has(id)));
}

/** Lista ordenada e sem duplicatas de UUIDs para comparação e envio determinísticos. */
export function sortCongregationIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].sort((a, b) => a.localeCompare(b));
}

/** Compara dois conjuntos de IDs de congregação sem depender de ordem ou duplicatas. */
export function sameCongregationIds(left: readonly string[], right: readonly string[]): boolean {
  const a = sortCongregationIds(left);
  const b = sortCongregationIds(right);

  if (a.length !== b.length) return false;
  return a.every((id, index) => id === b[index]);
}

/** Marca todas as congregações visíveis preservando as já selecionadas fora da busca. */
export function markVisibleIds(currentIds: readonly string[], visible: readonly Congregation[]): string[] {
  return sortCongregationIds([...currentIds, ...visible.map((item) => item.id)]);
}

/** Desmarca todas as congregações visíveis, exceto as travadas por já possuírem inscritos. */
export function clearVisibleIds(
  currentIds: readonly string[],
  visible: readonly Congregation[],
  lockedIds: ReadonlySet<string>,
): string[] {
  const removable = new Set(visible.filter((item) => !lockedIds.has(item.id)).map((item) => item.id));
  return sortCongregationIds(currentIds.filter((id) => !removable.has(id)));
}

/** Rótulos dos botões de ação em lote no desktop. */
export function formatDesktopBulkLabels(visibleCount: number, isSearching: boolean): { mark: string; clear: string } {
  if (!isSearching) {
    return { mark: "Marcar todas", clear: "Desmarcar todas" };
  }

  if (visibleCount === 1) {
    return { mark: "Marcar a encontrada", clear: "Desmarcar a encontrada" };
  }

  return {
    mark: `Marcar as ${visibleCount} encontradas`,
    clear: `Desmarcar as ${visibleCount} encontradas`,
  };
}

/** Rótulo do botão único de ação em lote no celular e no tablet. */
export function formatCompactBulkLabel(allVisibleSelected: boolean, isSearching: boolean): string {
  if (isSearching) {
    return allVisibleSelected ? "Desmarcar encontradas" : "Marcar encontradas";
  }

  return allVisibleSelected ? "Desmarcar todas" : "Marcar todas";
}
