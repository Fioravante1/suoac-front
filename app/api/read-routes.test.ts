import { beforeEach, describe, expect, it, vi } from "vitest";

import { readPaths } from "@/shared/api";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), httpClient: vi.fn() }));

vi.mock("@/shared/auth/session", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getSession: mocks.getSession,
}));
vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));

type RouteModule = Record<string, unknown> & {
  GET: (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
};

/** Todas as rotas de leitura, inclusive as que ainda vão nascer. As exportações têm teste próprio. */
const routes = Object.entries(import.meta.glob<RouteModule>(["./**/route.ts", "!./**/export/route.ts"]));

function call(route: RouteModule, file: string, id: string): Promise<Response> {
  const params = Object.fromEntries([...file.matchAll(/\[(\w+)\]/g)].map(([, name]) => [name, id]));

  return route.GET(new Request("https://suoac.com/api?page=1"), { params: Promise.resolve(params) });
}

describe.each(routes)("%s", (file, load) => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue({ id: "user-1", circuitId: "circuit-1" });
  });

  it("só tem GET", async () => {
    expect(Object.keys(await load())).toEqual(["GET"]);
  });

  it("sem sessão responde 401, sem cache e sem chamar a API", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await call(await load(), file, "40000000-0000-4000-8000-000000000001");

    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });
});

it.each(routes.filter(([file]) => file.includes("[")))(
  "%s recusa identificador inválido sem chamar a API",
  async (file, load) => {
    mocks.getSession.mockResolvedValue({ id: "user-1", circuitId: "circuit-1" });

    const response = await call(await load(), file, "../../users/me");

    expect(response.status).toBe(400);
    expect(mocks.httpClient).not.toHaveBeenCalled();
  },
);

/** Os endereços que as telas usam, com um valor qualquer em cada identificador. */
function listReadPaths(): string[] {
  const query = { page: 1, search: "Ana", congregationId: "id" };

  return [...Object.values(readPaths).flatMap<unknown>((group) => Object.values(group))].map((path) => {
    if (typeof path !== "function") return String(path);

    // Os objetos são os parâmetros de busca das listas; nos outros endereços, o argumento a mais é texto.
    const isSearch = path === readPaths.circuits.passengers || path === readPaths.congregations.passengers;

    return String(path("id", isSearch ? query : "id", 1));
  });
}

it("cada endereço usado pelas telas tem a sua rota, e cada rota é usada", () => {
  const usedRoutes = listReadPaths().map((path) => {
    const segments = path.split("?")[0].replace("/api/", "").split("/");
    const match = routes
      .map(([file]) => file)
      .filter((file) => {
        const parts = file.replace("./", "").replace("/route.ts", "").split("/");

        return (
          parts.length === segments.length &&
          parts.every((part, index) => (part.startsWith("[") ? segments[index] === "id" : part === segments[index]))
        );
      });

    expect(match, path).toHaveLength(1);
    return match[0];
  });

  expect(usedRoutes.sort()).toEqual(routes.map(([file]) => file).sort());
});
