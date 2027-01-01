type Read = (path: string) => unknown;

/**
 * Um `fetchRead` de teste, para o `vi.mock("@/shared/api")` da tela: responde pelo fim do caminho
 * (`{ "/overview": mocks.overview }`) e recusa leitura que o teste não previu.
 */
export function createFetchRead(reads: Record<string, Read>) {
  return async function fetchRead(path: string): Promise<unknown> {
    const [, read] = Object.entries(reads).find(([suffix]) => path.split("?")[0].endsWith(suffix)) ?? [];

    if (!read) throw new Error(`Leitura não simulada: ${path}`);

    return read(path);
  };
}
