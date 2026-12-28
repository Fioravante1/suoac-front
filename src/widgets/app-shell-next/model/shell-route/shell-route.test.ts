import { describe, expect, it } from "vitest";

import { isRedesignedRoute, isUnderPath } from "./shell-route";

describe("rota sob um caminho", () => {
  it.each(["/congregations", "/congregations/123"])("reconhece %s sob /congregations", (pathname) => {
    expect(isUnderPath(pathname, "/congregations")).toBe(true);
  });

  it("não confunde um prefixo de nome com subrota", () => {
    expect(isUnderPath("/congregationsx", "/congregations")).toBe(false);
  });
});

describe("contenção do conteúdo legado", () => {
  it.each(["/more", "/more/profile"])("deixa %s no tema escolhido", (route) => {
    expect(isRedesignedRoute(route, { isOverviewRedesigned: false })).toBe(true);
  });

  it.each([null, "/dashboard", "/financial", "/passengers", "/moreish", "/team"])(
    "mantém %s contido em claro",
    (route) => {
      expect(isRedesignedRoute(route, { isOverviewRedesigned: false })).toBe(false);
    },
  );

  it("deixa /dashboard no tema escolhido com a Visão geral nova", () => {
    expect(isRedesignedRoute("/dashboard", { isOverviewRedesigned: true })).toBe(true);
  });

  it.each([null, "/financial", "/passengers", "/congregations", "/team"])(
    "a Visão geral nova não tira %s da contenção",
    (route) => {
      expect(isRedesignedRoute(route, { isOverviewRedesigned: true })).toBe(false);
    },
  );
});
