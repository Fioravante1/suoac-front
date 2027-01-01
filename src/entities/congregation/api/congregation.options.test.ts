import { describe, expect, it, vi } from "vitest";

import {
  congregationEventStatusOptions,
  congregationEventStatusesOptions,
  congregationSelectOptions,
} from "./congregation.options";
const fetchRead = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: fetchRead,
}));

describe("congregationSelectOptions", () => {
  it("carrega todas as congregações do circuito para o seletor", async () => {
    const options = congregationSelectOptions("circuit-1");

    expect(options.queryKey).toEqual(["suoac", "congregations", "select", "circuit-1"]);
    expect(options.enabled).toBe(true);

    await options.queryFn();
    expect(fetchRead).toHaveBeenCalledWith("/api/circuits/circuit-1/congregations/selectable");
  });

  it("desabilita sem circuito", () => {
    expect(congregationSelectOptions("").enabled).toBe(false);
  });
});

describe("congregationEventStatusesOptions", () => {
  it("consulta a situação das congregações do evento, numa chave própria do evento", async () => {
    const options = congregationEventStatusesOptions("event-1");

    expect(options.queryKey).toEqual(["suoac", "congregations", "event-statuses", "event-1"]);
    expect(options.enabled).toBe(true);

    await options.queryFn();

    expect(fetchRead).toHaveBeenCalledWith("/api/events/event-1/congregation-statuses");
  });

  it("não consulta sem evento", () => {
    expect(congregationEventStatusesOptions("").enabled).toBe(false);
  });
});

describe("congregationEventStatusOptions", () => {
  it("consulta status só com evento e congregação válidos", () => {
    expect(congregationEventStatusOptions("", "c1").enabled).toBe(false);
    expect(congregationEventStatusOptions("e1", "").enabled).toBe(false);
    expect(congregationEventStatusOptions("e1", "c1").queryKey).toEqual([
      "suoac",
      "congregations",
      "event-status",
      "e1",
      "c1",
    ]);
  });
});
