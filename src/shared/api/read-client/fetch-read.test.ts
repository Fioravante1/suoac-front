import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFER_RENEWAL_HEADER,
  RENEWAL_REQUIRED_CODE,
  SESSION_EXPIRED_DIGEST,
  SESSION_EXPIRED_MESSAGE,
} from "@/shared/auth/constants";
import { isSessionExpiredError } from "@/shared/auth/session-redirect";

import { API_UNAVAILABLE_DIGEST, READ_TIMEOUT_MESSAGE, isApiUnavailableError } from "../request-timeout";

import { fetchRead } from "./fetch-read";

const fetchMock = vi.fn<typeof fetch>();

describe("fetchRead", () => {
  beforeEach(() => vi.stubGlobal("fetch", fetchMock));
  afterEach(() => vi.unstubAllGlobals());

  it("devolve o JSON da resposta, inclusive null, sem usar o cache do navegador", async () => {
    fetchMock.mockResolvedValue(Response.json(null));

    await expect(fetchRead("/api/events/selected")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/events/selected", expect.objectContaining({ cache: "no-store" }));
  });

  it("reconhece a sessão expirada", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: SESSION_EXPIRED_MESSAGE, code: SESSION_EXPIRED_DIGEST }, { status: 401 }),
    );

    await expect(fetchRead("/api/users/me")).rejects.toSatisfy(isSessionExpiredError);
  });

  it("reconhece a API sem resposta, com a mensagem dela", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: READ_TIMEOUT_MESSAGE, code: API_UNAVAILABLE_DIGEST }, { status: 504 }),
    );

    const error: unknown = await fetchRead("/api/users/me").catch((reason: unknown) => reason);

    expect(isApiUnavailableError(error)).toBe(true);
    expect(error).toMatchObject({ status: 504, message: READ_TIMEOUT_MESSAGE });
  });

  it("mantém o status do limite de tentativas", async () => {
    fetchMock.mockResolvedValue(Response.json({ message: "Muitas requisições" }, { status: 429 }));

    await expect(fetchRead("/api/users/me")).rejects.toMatchObject({ status: 429, message: "Muitas requisições" });
  });

  it.each([["<html>Bad Gateway</html>"], ["null"]])("falha com mensagem própria quando o corpo é %s", async (body) => {
    fetchMock.mockResolvedValue(new Response(body, { status: 502 }));

    await expect(fetchRead("/api/users/me")).rejects.toMatchObject({
      status: 502,
      message: "Não foi possível carregar os dados. Tente novamente.",
    });
  });
});

describe("fetchRead com o token vencido", () => {
  const paths = ["/api/users/me", "/api/circuits/me", "/api/events/selected"];
  const RENEWAL = "/api/auth/renewal";

  /** O servidor: avisa a primeira tentativa, renova com `answerRenewal` e atende a segunda. */
  function serve(answerRenewal: (signal: AbortSignal) => Promise<Response>) {
    fetchMock.mockImplementation(async (input, init) => {
      const path = String(input);

      if (path === RENEWAL) return answerRenewal(init?.signal as AbortSignal);
      if (path.endsWith("?_renewal=0.conta")) return Response.json(path);

      expect(new Headers(init?.headers).has(DEFER_RENEWAL_HEADER)).toBe(true);

      return Response.json({ code: RENEWAL_REQUIRED_CODE, retryPath: `${path}?_renewal=0.conta` }, { status: 401 });
    });
  }

  function countCalls(match: (path: string) => boolean): number {
    return fetchMock.mock.calls.filter(([input]) => match(String(input))).length;
  }

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("as leituras juntas dividem uma renovação e tentam de novo uma vez, sem adiar outra", async () => {
    serve(async () => Response.json(null));

    await expect(Promise.all(paths.map((path) => fetchRead(path)))).resolves.toEqual(
      paths.map((path) => `${path}?_renewal=0.conta`),
    );
    expect(countCalls((path) => path === RENEWAL)).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(paths.length * 2 + 1);
  });

  it("recusada a renovação, todas recebem a sessão expirada, e nenhuma tenta de novo", async () => {
    serve(async () =>
      Response.json({ message: SESSION_EXPIRED_MESSAGE, code: SESSION_EXPIRED_DIGEST }, { status: 401 }),
    );

    const errors = await Promise.all(paths.map((path) => fetchRead(path).catch((error: unknown) => error)));

    expect(errors.every(isSessionExpiredError)).toBe(true);
    expect(countCalls((path) => path.includes("_renewal"))).toBe(0);
    expect(countCalls((path) => path === RENEWAL)).toBe(1);
  });

  it("sem resposta nenhuma, desiste no prazo com o erro de API fora", async () => {
    const deadline = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
    serve((signal) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason))));

    const reads = paths.map((path) => fetchRead(path).catch((error: unknown) => error));
    await vi.waitFor(() => expect(countCalls((path) => path === RENEWAL)).toBe(1));
    deadline.abort();

    expect((await Promise.all(reads)).every(isApiUnavailableError)).toBe(true);
    timeout.mockRestore();
  });

  it("o servidor que insiste em pedir renovação não causa laço", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input) === RENEWAL
        ? Response.json(null)
        : Response.json({ code: RENEWAL_REQUIRED_CODE, retryPath: "/api/users/me?x=1" }, { status: 401 }),
    );

    await expect(fetchRead("/api/users/me")).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
