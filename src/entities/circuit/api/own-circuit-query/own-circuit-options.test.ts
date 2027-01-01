import { describe, expect, it, vi } from "vitest";

const fetchReadMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: fetchReadMock,
}));

import { ownCircuitOptions } from "./own-circuit-options";

describe("ownCircuitOptions", () => {
  it("guarda o circuito no cache pela chave do circuito da sessão", () => {
    expect(ownCircuitOptions("circuit-1").queryKey).toEqual(["suoac", "circuits", "own", "circuit-1"]);
  });

  it("busca o circuito da sessão", async () => {
    fetchReadMock.mockResolvedValue({ id: "circuit-1" });

    await ownCircuitOptions("circuit-1").queryFn();

    expect(fetchReadMock).toHaveBeenCalledWith("/api/circuits/me");
  });

  it("deixa a falha com quem consome, sem levá-la à error boundary", () => {
    expect(ownCircuitOptions("circuit-1").throwOnError).toBe(false);
  });

  it("não busca sem circuito na sessão", () => {
    expect(ownCircuitOptions("").enabled).toBe(false);
  });
});
