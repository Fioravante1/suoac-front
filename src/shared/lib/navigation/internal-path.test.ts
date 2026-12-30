import { describe, expect, it } from "vitest";

import { toInternalPath } from "./internal-path";

describe("toInternalPath", () => {
  it.each([
    ["caminho simples", "/financial", "/financial"],
    ["raiz", "/", "/"],
    ["query", "/passengers?page=3", "/passengers?page=3"],
    ["query e âncora", "/events/abc?tab=dias&page=2#inscritos", "/events/abc?tab=dias&page=2#inscritos"],
    ["endereço dentro da query", "/events?ref=https://site.example/a", "/events?ref=https://site.example/a"],
    ["caracteres codificados", "/events/s%C3%A3o%20paulo", "/events/s%C3%A3o%20paulo"],
    ["segmentos relativos já resolvidos", "/events/../financial", "/financial"],
    ["acento sem codificação", "/events/são", "/events/s%C3%A3o"],
  ])("aceita %s", (_, address, expected) => {
    expect(toInternalPath(address)).toBe(expected);
  });

  it.each([
    ["endereço completo", "https://site.example/a"],
    ["endereço completo em maiúsculas", "HTTPS://SITE.EXAMPLE"],
    ["protocolo relativo", "//site.example/a"],
    ["três barras", "///site.example"],
    ["barra e barra invertida", "/\\site.example"],
    ["barras invertidas", "\\\\site.example"],
    ["barra invertida e barra", "\\/site.example"],
    ["tabulação no meio", "/\t/site.example"],
    ["quebra de linha no meio", "/\n/site.example"],
    ["retorno de carro no meio", "/\r/site.example"],
    ["tabulação antes da barra invertida", "/\t\\site.example"],
    ["espaço no começo", " //site.example"],
    ["caractere de controle no começo", "\u0001//site.example"],
    ["credenciais", "//suoac.com@site.example/a"],
    ["credenciais no endereço completo", "https://suoac.com:senha@site.example"],
    ["credenciais sobre a origem de referência", "//usuario:senha@internal.invalid/a"],
    ["porta", "//site.example:8443"],
    ["segmento de ponto antes de barras duplas", "/.//site.example"],
    ["segmento de volta antes de barras duplas", "/a/..//site.example"],
    ["segmento de ponto codificado", "/%2e//site.example"],
    ["segmento de ponto com barra invertida", "/.\\\\site.example"],
    ["barras duplas para a origem de referência", "/.//internal.invalid/a"],
    ["segunda barra codificada", "/%2Fsite.example"],
    ["segunda barra invertida codificada", "/%5Csite.example"],
    ["barras codificadas", "%2F%2Fsite.example"],
    ["endereço completo codificado", "https%3A%2F%2Fsite.example"],
    ["tabulação codificada", "/%09/site.example"],
    ["esquema javascript", "javascript:alert(1)"],
    ["esquema javascript com tabulação", "java\tscript:alert(1)"],
    ["esquema data", "data:text/html,oi"],
    ["esquema mailto", "mailto:a@site.example"],
    ["esquema blob", "blob:https://internal.invalid/a"],
    ["esquema sem barras", "https:site.example"],
  ])("recusa %s", (_, address) => {
    expect(toInternalPath(address)).toBeNull();
  });

  it.each([
    ["ausente", undefined],
    ["nulo", null],
    ["vazio", ""],
    ["só espaços", "   "],
    ["caminho relativo", "financial"],
    ["só a query", "?page=2"],
    ["só a âncora", "#inscritos"],
    ["host inválido", "//["],
    ["só barras", "//"],
    ["codificação incompleta", "/events/%E0%A4%A"],
  ])("recusa valor %s", (_, address) => {
    expect(toInternalPath(address)).toBeNull();
  });
});
