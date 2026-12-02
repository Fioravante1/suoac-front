import { describe, expect, it } from "vitest";

import { formatCircuitDetails, formatCircuitLocation, formatCircuitName } from "./circuit";

describe("formatCircuitName", () => {
  it("antepõe a palavra Circuito ao identificador", () => {
    expect(formatCircuitName({ name: "SP-17" })).toBe("Circuito SP-17");
  });

  it("mantém o identificador como a API o devolve, inclusive com espaço", () => {
    expect(formatCircuitName({ name: "SP-019 A" })).toBe("Circuito SP-019 A");
  });
});

describe("formatCircuitLocation", () => {
  it("junta a cidade e a UF com vírgula", () => {
    expect(formatCircuitLocation({ city: "Campinas", state: "SP" })).toBe("Campinas, SP");
  });
});

describe("formatCircuitDetails", () => {
  const base = { city: "Campinas", state: "SP" };
  const paulo = { id: "a1", name: "Paulo Santos" };
  const lucas = { id: "a2", name: "Lucas Lima" };

  it("mostra a contagem e o assistente", () => {
    expect(formatCircuitDetails({ ...base, congregationCount: 12, assistants: [paulo] })).toBe(
      "12 congregações · assistente: Paulo Santos",
    );
  });

  it("lista os assistentes no plural quando há mais de um", () => {
    expect(formatCircuitDetails({ ...base, congregationCount: 12, assistants: [paulo, lucas] })).toBe(
      "12 congregações · assistentes: Paulo Santos, Lucas Lima",
    );
  });

  it("omite o assistente quando não há nenhum", () => {
    expect(formatCircuitDetails({ ...base, congregationCount: 12, assistants: [] })).toBe("12 congregações");
  });

  it("trata a ausência da lista como sem assistente", () => {
    expect(formatCircuitDetails({ ...base, congregationCount: 3 })).toBe("3 congregações");
  });

  it.each([
    [0, "0 congregações"],
    [1, "1 congregação"],
    [2, "2 congregações"],
  ])("flexiona %i no singular ou no plural", (count, expected) => {
    expect(formatCircuitDetails({ ...base, congregationCount: count, assistants: [] })).toBe(expected);
  });

  it("cai na cidade e na UF quando a API não manda a contagem", () => {
    expect(formatCircuitDetails(base)).toBe("Campinas, SP");
  });

  it("cai na cidade e na UF quando a contagem vem nula", () => {
    const circuit = { ...base, congregationCount: null } as unknown as Parameters<typeof formatCircuitDetails>[0];

    expect(formatCircuitDetails(circuit)).toBe("Campinas, SP");
  });
});
