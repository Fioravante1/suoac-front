import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const headersMock = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ headers: headersMock }));

import { readRenewalOutcome, withRenewalOutcome } from "./renewal-outcome";

beforeEach(() => {
  headersMock.mockReset();
});

describe("resultado da renovação", () => {
  it("chega do proxy a quem chama a API", async () => {
    headersMock.mockResolvedValue(withRenewalOutcome(new Headers({ accept: "*/*" }), "other-account"));

    expect(await readRenewalOutcome()).toBe("other-account");
  });

  it("descarta o valor que veio do navegador e preserva o resto", async () => {
    const forged = withRenewalOutcome(new Headers({ accept: "*/*" }), "ended");
    const cleaned = withRenewalOutcome(forged, null);
    headersMock.mockResolvedValue(cleaned);

    expect(await readRenewalOutcome()).toBeNull();
    expect(cleaned.get("accept")).toBe("*/*");
  });

  it("ignora valor desconhecido e a falta de requisição", async () => {
    headersMock.mockResolvedValueOnce(new Headers({ "x-suoac-renewal": "qualquer" }));
    expect(await readRenewalOutcome()).toBeNull();

    headersMock.mockRejectedValueOnce(new Error("fora de uma requisição"));
    expect(await readRenewalOutcome()).toBeNull();
  });
});
