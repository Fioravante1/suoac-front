import { expect, it, vi } from "vitest";

import { createFetchRead } from "./read-testing";

it("responde pelo fim do caminho, sem os parâmetros de busca", async () => {
  const passengers = vi.fn().mockReturnValue(["Ana"]);
  const fetchRead = createFetchRead({ "/passengers": passengers });

  await expect(fetchRead("/api/events/e1/passengers?page=1")).resolves.toEqual(["Ana"]);
  expect(passengers).toHaveBeenCalledWith("/api/events/e1/passengers?page=1");
});

it("recusa a leitura que o teste não previu", async () => {
  await expect(createFetchRead({})("/api/users/me")).rejects.toThrow("Leitura não simulada: /api/users/me");
});
