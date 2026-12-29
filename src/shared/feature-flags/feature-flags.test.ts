import type { IncomingMessage } from "node:http";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildRedesignFlagDescription, redesignAppShellFlag } from "./feature-flags";
import { redesignAppShellFlag as exportedFlag } from "./index";

const mocks = vi.hoisted(() => ({ decide: vi.fn() }));
vi.mock("@flags-sdk/vercel", () => ({ vercelAdapter: () => ({ decide: mocks.decide }) }));

describe("descrição das flags de redesign", () => {
  it("diz a fatia, o propósito e o card que remove a flag", () => {
    // Quem abre o painel da Vercel meses depois precisa saber, sem recorrer ao
    // código, que a flag é temporária e quem a mata.
    expect(
      buildRedesignFlagDescription({
        description: "Serve a casca do evento redesenhada.",
        slice: "Fatia 2 — Shell",
        removalCard: "SUC-99",
      }),
    ).toBe("[Fatia 2 — Shell] Serve a casca do evento redesenhada. Temporária — remover em SUC-99.");
  });

  it("marca toda flag de redesign como temporária", () => {
    const description = buildRedesignFlagDescription({
      description: "Qualquer coisa.",
      slice: "Fatia 2 — Shell",
      removalCard: "SUC-99",
    });

    expect(description).toContain("Temporária");
    expect(description).toContain("SUC-99");
  });
});

describe("flag do shell novo", () => {
  it("expõe a flag com fallback desligado e card de remoção", () => {
    expect(exportedFlag).toBe(redesignAppShellFlag);
    expect(redesignAppShellFlag.key).toBe("REDESIGN_APP_SHELL");
    expect(redesignAppShellFlag.defaultValue).toBe(false);
    expect(redesignAppShellFlag.description).toContain("SUC-114");
  });
});

describe("falha ao avaliar uma flag", () => {
  beforeEach(() => vi.clearAllMocks());

  // Com a requisição explícita, o Flags SDK lê os cabeçalhos dela e dispensa o contexto do Next.
  function buildRequest() {
    return { headers: {}, cookies: {} } as IncomingMessage & { cookies: Record<string, string> };
  }

  it("deixa o shell novo desligado, que é o que mantém a tela atual no ar", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mocks.decide.mockRejectedValue(new Error("Vercel Flags fora do ar"));

    await expect(redesignAppShellFlag(buildRequest())).resolves.toBe(false);
    expect(mocks.decide).toHaveBeenCalledOnce();
  });

  it("segue o valor do provedor quando ele responde", async () => {
    mocks.decide.mockResolvedValue(true);

    await expect(redesignAppShellFlag(buildRequest())).resolves.toBe(true);
  });
});
