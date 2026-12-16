import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockHeaders = vi.fn();

vi.mock("next/headers", () => ({
  headers: () => mockHeaders(),
}));

import { getBffOriginHeaders } from "./client-ip-headers";

const VALID_SECRET = "segredo-bff-com-pelo-menos-32-caracteres-0001";

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("getBffOriginHeaders", () => {
  it("retorna objeto vazio sem ler headers quando BFF_SECRET nao esta configurado", async () => {
    vi.stubEnv("BFF_SECRET", "");

    const result = await getBffOriginHeaders();

    expect(result).toEqual({});
    expect(mockHeaders).not.toHaveBeenCalled();
  });

  it("prioriza x-vercel-forwarded-for sobre x-real-ip e x-forwarded-for", async () => {
    vi.stubEnv("BFF_SECRET", VALID_SECRET);
    mockHeaders.mockResolvedValue(
      new Headers({
        "x-vercel-forwarded-for": "198.51.100.1, 10.0.0.1",
        "x-real-ip": "198.51.100.2",
        "x-forwarded-for": "198.51.100.3",
      }),
    );

    const result = await getBffOriginHeaders();

    expect(result).toEqual({
      "X-BFF-Secret": VALID_SECRET,
      "X-Client-IP": "198.51.100.1",
    });
  });

  it("usa x-real-ip quando x-vercel-forwarded-for nao esta presente", async () => {
    vi.stubEnv("BFF_SECRET", VALID_SECRET);
    mockHeaders.mockResolvedValue(
      new Headers({
        "x-real-ip": "198.51.100.2",
        "x-forwarded-for": "198.51.100.3",
      }),
    );

    const result = await getBffOriginHeaders();

    expect(result).toEqual({
      "X-BFF-Secret": VALID_SECRET,
      "X-Client-IP": "198.51.100.2",
    });
  });

  it("extrai o primeiro IP de x-forwarded-for quando os demais estao ausentes", async () => {
    vi.stubEnv("BFF_SECRET", VALID_SECRET);
    mockHeaders.mockResolvedValue(
      new Headers({
        "x-forwarded-for": " 2001:db8::1 , 10.0.0.5 ",
      }),
    );

    const result = await getBffOriginHeaders();

    expect(result).toEqual({
      "X-BFF-Secret": VALID_SECRET,
      "X-Client-IP": "2001:db8::1",
    });
  });

  it("retorna objeto vazio quando nenhum header de IP esta presente", async () => {
    vi.stubEnv("BFF_SECRET", VALID_SECRET);
    mockHeaders.mockResolvedValue(new Headers());

    const result = await getBffOriginHeaders();

    expect(result).toEqual({});
  });

  it("retorna objeto vazio quando headers() e chamado fora de um escopo de requisicao", async () => {
    vi.stubEnv("BFF_SECRET", VALID_SECRET);
    mockHeaders.mockRejectedValue(new Error("called outside a request scope"));

    const result = await getBffOriginHeaders();

    expect(result).toEqual({});
  });
});
