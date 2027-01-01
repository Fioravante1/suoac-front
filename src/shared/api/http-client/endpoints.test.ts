import { expect, it } from "vitest";

import { endpoints } from "./endpoints";

it("codifica os identificadores, que nunca mudam o caminho da API", () => {
  const paths = Object.values(endpoints)
    .flatMap<unknown>((group) => Object.values(group))
    .filter((path) => typeof path === "function")
    .map((path) => String(path("../a?b", "../a?b", "../a?b")));

  expect(paths.length).toBeGreaterThan(0);
  // O formato da exportação é de uma lista fechada, não um identificador.
  expect(paths.filter((path) => path.includes("../") && !path.includes("/export"))).toEqual([]);
  expect(endpoints.events.detail("../a?b")).toBe("/events/..%2Fa%3Fb");
});
