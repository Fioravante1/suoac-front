import { describe, expect, it } from "vitest";

import { readPaths } from "./read-paths";

describe("readPaths", () => {
  it("codifica o identificador, que nunca vira outro segmento nem parâmetro", () => {
    expect(readPaths.events.detail("../users/me?x=1#y")).toBe("/api/events/..%2Fusers%2Fme%3Fx%3D1%23y");
    expect(readPaths.events.congregationStatus("e/1", "c/2")).toBe("/api/events/e%2F1/congregation-statuses/c%2F2");
  });

  it("envia a página e, só quando preenchidos, a busca sem espaços nas pontas e a congregação", () => {
    expect(readPaths.circuits.passengers("c1", { page: 2, search: " João & Ana ", congregationId: "g1" })).toBe(
      "/api/circuits/c1/passengers?page=2&search=Jo%C3%A3o+%26+Ana&congregationId=g1",
    );
    expect(readPaths.circuits.passengers("c1", { page: 1, search: "  ", congregationId: "" })).toBe(
      "/api/circuits/c1/passengers?page=1",
    );
    expect(readPaths.events.refunds("e1")).toBe("/api/events/e1/refunds");
  });
});
