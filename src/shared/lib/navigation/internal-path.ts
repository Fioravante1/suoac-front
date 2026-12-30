/** Origem que nao existe (`.invalid` e reservado): serve so de base para interpretar o endereco no servidor. */
const REFERENCE_ORIGIN = "https://internal.invalid";

/** Interpreta o endereco como o navegador faria; `null` se ele for invalido ou sair da origem de referencia. */
function resolveOnReference(address: string, basePath = "/"): URL | null {
  try {
    const url = new URL(address, `${REFERENCE_ORIGIN}${basePath}`);

    return url.origin === REFERENCE_ORIGIN ? url : null;
  } catch {
    return null;
  }
}

/** Endereco relativo (`eventos`, `?page=2`, vazio) muda conforme a pagina em que e lido; o absoluto, nao. */
function dependsOnCurrentPage(address: string): boolean {
  return resolveOnReference(address, "/a/")?.href !== resolveOnReference(address, "/b/")?.href;
}

function decodePath(pathname: string): string | null {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return null;
  }
}

/**
 * Converte um endereco vindo de fora (query string, corpo de requisicao) no caminho interno que ele
 * representa — caminho, query e ancora —, ou `null` quando ele nao e um caminho deste site.
 *
 * A decisao sai da URL **ja interpretada**, nunca do texto: o navegador normaliza o endereco antes de
 * segui-lo, e uma checagem de prefixo ou de expressao regular avalia outra coisa. Pelo mesmo motivo, o
 * que volta e o resultado da interpretacao, e nao o texto recebido.
 *
 * O resultado e interpretado de novo, porque o proximo a le-lo vai fazer isso: ele precisa chegar ao
 * mesmo lugar tanto como esta quanto com o caminho decodificado.
 *
 * Funciona no servidor, onde a origem publica nao e conhecida: por isso a base de referencia, e por
 * isso um endereco completo e recusado mesmo quando aponta para o proprio site.
 */
export function toInternalPath(address: string | null | undefined): string | null {
  if (!address || dependsOnCurrentPage(address)) return null;

  const url = resolveOnReference(address);

  if (!url) return null;

  const path = `${url.pathname}${url.search}${url.hash}`;
  const decodedPath = decodePath(url.pathname);

  if (resolveOnReference(path)?.href !== url.href) return null;
  if (decodedPath === null || !resolveOnReference(decodedPath)) return null;

  return path;
}
