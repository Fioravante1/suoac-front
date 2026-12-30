import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError } from "@/shared/api/http-client";

const httpClient = vi.fn();
const createSession = vi.fn();

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api/http-client")>()),
  httpClient: (...args: unknown[]) => httpClient(...args),
}));

vi.mock("@/shared/auth/session", () => ({
  createSession: (...args: unknown[]) => createSession(...args),
  toSessionLifetime: (response: { extendedSession?: boolean; refreshExpiresIn?: number }) => ({
    extended: response.extendedSession === true,
    refreshExpiresIn: response.refreshExpiresIn ?? 604800,
  }),
}));

const { signInAction } = await import("./sign-in-action");

const CREDENTIALS = { email: "coordenador@circuito.org", password: "senha-correta", rememberMe: false };

function givenBackendAccepts(
  name = "Fioravante Chiozzi",
  mustChangePassword = false,
  lifetime: { extendedSession: boolean; refreshExpiresIn: number } = {
    extendedSession: false,
    refreshExpiresIn: 604800,
  },
) {
  httpClient.mockResolvedValue({
    accessToken: "token-de-acesso",
    refreshToken: "token-de-renovacao",
    ...lifetime,
    user: {
      id: "1",
      name,
      email: CREDENTIALS.email,
      role: "CIRCUIT_COORDINATOR",
      isActive: true,
      circuitId: "c1",
      congregationId: null,
      mustChangePassword,
    },
  });
}

beforeEach(() => {
  httpClient.mockReset();
  createSession.mockReset();
});

describe("signInAction", () => {
  it("abre a sessão e devolve o primeiro nome de quem entrou", async () => {
    givenBackendAccepts("Fioravante Chiozzi");

    const result = await signInAction(CREDENTIALS);

    expect(createSession).toHaveBeenCalledWith(
      "token-de-acesso",
      "token-de-renovacao",
      expect.objectContaining({ email: CREDENTIALS.email }),
      { extended: false, refreshExpiresIn: 604800 },
    );
    expect(result).toEqual({ status: "success", firstName: "Fioravante", redirectTo: "/dashboard" });
  });

  it("pede a sessão estendida ao backend e grava o cookie pelo tempo que ele informa", async () => {
    givenBackendAccepts("Fioravante Chiozzi", false, { extendedSession: true, refreshExpiresIn: 2592000 });

    await signInAction({ ...CREDENTIALS, rememberMe: true });

    expect(httpClient).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: { email: CREDENTIALS.email, password: CREDENTIALS.password, rememberMe: true },
      }),
    );
    expect(createSession).toHaveBeenCalledWith(
      "token-de-acesso",
      "token-de-renovacao",
      expect.objectContaining({ email: CREDENTIALS.email }),
      { extended: true, refreshExpiresIn: 2592000 },
    );
  });

  it("devolve ao usuário a tela de onde ele foi barrado", async () => {
    givenBackendAccepts();

    const result = await signInAction({ ...CREDENTIALS, returnUrl: "/passengers?page=3" });

    expect(result).toEqual(expect.objectContaining({ redirectTo: "/passengers?page=3" }));
  });

  it("preserva a query e a âncora do destino", async () => {
    givenBackendAccepts();

    const result = await signInAction({ ...CREDENTIALS, returnUrl: "/events/abc?page=2#inscritos" });

    expect(result).toEqual(expect.objectContaining({ redirectTo: "/events/abc?page=2#inscritos" }));
  });

  // A tabela completa de enderecos esta em `shared/lib/navigation/internal-path.test.ts`.
  it.each(["https://site.example/a", "//site.example/a", "/\\site.example", "financial", ""])(
    "leva ao painel quando o destino não é um caminho do próprio site: %j",
    async (returnUrl) => {
      givenBackendAccepts();

      const result = await signInAction({ ...CREDENTIALS, returnUrl });

      expect(result).toEqual(expect.objectContaining({ redirectTo: "/dashboard" }));
    },
  );

  it("manda trocar a senha provisória antes de qualquer outro destino", async () => {
    givenBackendAccepts("Fioravante", true);

    const result = await signInAction({ ...CREDENTIALS, returnUrl: "/financial" });

    expect(result).toEqual(expect.objectContaining({ redirectTo: "/change-password" }));
  });

  it("explica credencial inválida em português, sem código de status", async () => {
    httpClient.mockRejectedValue(new HttpError(401, "Unauthorized"));

    const result = await signInAction(CREDENTIALS);

    expect(result).toEqual({ status: "error", message: "E-mail ou senha incorretos." });
    expect(createSession).not.toHaveBeenCalled();
  });

  it("diz quanto falta quando a conta está em espera por excesso de erros", async () => {
    httpClient.mockRejectedValue(
      new HttpError(429, "Too Many Requests", { code: "LOGIN_THROTTLED", retryAfterSeconds: 30 }),
    );

    const result = await signInAction(CREDENTIALS);

    expect(result).toEqual({
      status: "error",
      message: "Muitas tentativas. Aguarde 30 segundos e tente de novo.",
    });
    expect(createSession).not.toHaveBeenCalled();
  });

  it("não culpa a conexão quando o limite por endereço estoura", async () => {
    httpClient.mockRejectedValue(new HttpError(429, "Too Many Requests"));

    const result = await signInAction(CREDENTIALS);

    expect(result).toEqual({ status: "error", message: expect.stringContaining("Muitas tentativas") });
  });

  it("oferece caminho de recuperação quando a falha não é de credencial", async () => {
    httpClient.mockRejectedValue(new Error("rede fora do ar"));

    const result = await signInAction(CREDENTIALS);

    expect(result).toEqual({
      status: "error",
      message: "Não foi possível entrar agora. Verifique sua conexão e tente novamente.",
    });
  });

  it("não chega a chamar a API com dados que já são inválidos", async () => {
    const result = await signInAction({ email: "nao-e-email", password: "123", rememberMe: false });

    expect(httpClient).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "error", message: "Dados inválidos. Confira o e-mail e a senha." });
  });
});
