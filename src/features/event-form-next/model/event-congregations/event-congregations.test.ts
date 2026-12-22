import { describe, expect, it } from "vitest";

import type { Congregation } from "@/entities/congregation";

import {
  clearVisibleIds,
  filterActiveCongregationIds,
  filterCongregations,
  formatAudienceLabel,
  formatCommittedCount,
  formatCompactBulkLabel,
  formatCongregationMeta,
  formatDesktopBulkLabels,
  formatEnrolledBadge,
  formatLockedCongregationsNote,
  formatSelectionCount,
  markVisibleIds,
  normalizeCongregationSearch,
  sameCongregationIds,
  sortCongregationIds,
} from "./event-congregations";

const congregations: Congregation[] = [
  {
    id: "c-1",
    name: "Jardim das Flores",
    code: "31245",
    email: null,
    city: "Campinas",
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "c-2",
    name: "São José do Norte",
    code: "48900",
    email: null,
    city: "Paulínia",
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "c-3",
    name: "Vila Nova",
    code: "50120",
    email: null,
    city: null,
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("event-congregations", () => {
  it("normaliza busca ignorando acento e maiúsculas", () => {
    expect(normalizeCongregationSearch("Paulínia — SÃO JOSÉ")).toBe("paulinia — sao jose");
  });

  it("filtra por nome, código ou cidade sem depender de acento", () => {
    expect(filterCongregations(congregations, "  ")).toHaveLength(3);
    expect(filterCongregations(congregations, "sao jose").map((item) => item.id)).toEqual(["c-2"]);
    expect(filterCongregations(congregations, "31245").map((item) => item.id)).toEqual(["c-1"]);
    expect(filterCongregations(congregations, "paulinia").map((item) => item.id)).toEqual(["c-2"]);
    expect(filterCongregations(congregations, "inexistente")).toEqual([]);
  });

  it("formata metadados da linha com ou sem cidade", () => {
    expect(formatCongregationMeta(congregations[0])).toBe("Cód. 31245 · Campinas");
    expect(formatCongregationMeta(congregations[2])).toBe("Cód. 50120");
  });

  it("formata selo de inscritos no singular e plural", () => {
    expect(formatEnrolledBadge(1)).toBe("1 inscrito");
    expect(formatEnrolledBadge(38)).toBe("38 inscritos");
  });

  it("formata contagens do seletor e da linha de resumo", () => {
    expect(formatSelectionCount(0, 24)).toBe("Nenhuma marcada");
    expect(formatSelectionCount(1, 1)).toBe("A única marcada");
    expect(formatSelectionCount(24, 24)).toBe("As 24 marcadas");
    expect(formatSelectionCount(22, 24)).toBe("22 de 24 participam");

    expect(formatCommittedCount(0, 24)).toBe("Nenhuma marcada");
    expect(formatCommittedCount(1, 1)).toBe("A única participa");
    expect(formatCommittedCount(24, 24)).toBe("As 24 participam");
    expect(formatCommittedCount(22, 24)).toBe("22 de 24 participam");
  });

  it("formata aviso âmbar de congregações travadas no singular e plural", () => {
    expect(formatLockedCongregationsNote(1)).toContain("1 congregação já tem passageiros inscritos");
    expect(formatLockedCongregationsNote(3)).toContain("3 congregações já têm passageiros inscritos");
    expect(formatLockedCongregationsNote(1, true)).toContain("1 congregação tem passageiros inscritos");
    expect(formatLockedCongregationsNote(2, true)).toContain("2 congregações têm passageiros inscritos");
  });

  it("formata linha de visibilidade da prévia para todos os cenários", () => {
    expect(formatAudienceLabel(true, 0, 0)).toBe("Visível para todas as congregações");
    expect(formatAudienceLabel(true, 0, 1)).toBe("Visível para a única congregação do circuito");
    expect(formatAudienceLabel(true, 0, 24)).toBe("Visível para todas as 24 congregações");
    expect(formatAudienceLabel(false, 0, 24)).toBe("Nenhuma congregação vai ver o evento");
    expect(formatAudienceLabel(false, 1, 1)).toBe("Visível para 1 de 1 congregação");
    expect(formatAudienceLabel(false, 22, 24)).toBe("Visível para 22 de 24 congregações");
    expect(formatAudienceLabel(false, 1, 0)).toBe("Visível para 1 congregação");
    expect(formatAudienceLabel(false, 5, 0)).toBe("Visível para 5 congregações");
  });

  it("ordena e compara conjuntos de IDs ignorando duplicatas e ordem", () => {
    expect(sortCongregationIds(["c-2", "c-1", "c-2"])).toEqual(["c-1", "c-2"]);
    expect(sameCongregationIds(["c-2", "c-1"], ["c-1", "c-2"])).toBe(true);
    expect(sameCongregationIds(["c-1"], ["c-1", "c-2"])).toBe(false);
    expect(filterActiveCongregationIds(["c-2", "c-inativa", "c-1"], congregations)).toEqual(["c-1", "c-2"]);
    expect(filterActiveCongregationIds(["c-2", "c-1"], [])).toEqual(["c-1", "c-2"]);
  });

  it("marca visíveis preservando seleções fora da busca e desmarca preservando travadas", () => {
    expect(markVisibleIds(["c-3"], [congregations[0]])).toEqual(["c-1", "c-3"]);
    expect(clearVisibleIds(["c-1", "c-2", "c-3"], [congregations[0], congregations[1]], new Set(["c-1"]))).toEqual([
      "c-1",
      "c-3",
    ]);
  });

  it("ajusta rótulos dos botões de ação em lote no desktop e no compacto", () => {
    expect(formatDesktopBulkLabels(3, false)).toEqual({ mark: "Marcar todas", clear: "Desmarcar todas" });
    expect(formatDesktopBulkLabels(1, true)).toEqual({
      mark: "Marcar a encontrada",
      clear: "Desmarcar a encontrada",
    });
    expect(formatDesktopBulkLabels(4, true)).toEqual({
      mark: "Marcar as 4 encontradas",
      clear: "Desmarcar as 4 encontradas",
    });

    expect(formatCompactBulkLabel(false, false)).toBe("Marcar todas");
    expect(formatCompactBulkLabel(true, false)).toBe("Desmarcar todas");
    expect(formatCompactBulkLabel(false, true)).toBe("Marcar encontradas");
    expect(formatCompactBulkLabel(true, true)).toBe("Desmarcar encontradas");
  });
});
