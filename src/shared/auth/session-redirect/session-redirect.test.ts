import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  PASSWORD_CHANGE_REQUIRED_CODE,
  PASSWORD_CHANGE_REQUIRED_MESSAGE,
  SESSION_EXPIRED_CODE,
  SESSION_EXPIRED_DIGEST,
  SESSION_EXPIRED_MESSAGE,
} from "../constants";

import {
  isSessionExpiredError,
  redirectToSessionExpired,
  reloadAsCurrentAccount,
  leaveAfterSignOut,
  isPasswordChangeRequiredError,
  redirectToPasswordChangeRequired,
  redirectOnAuthError,
  resetSessionRedirect,
  subscribeToSessionRedirect,
} from "./session-redirect";

const mockLocationHref = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  resetSessionRedirect();

  Object.defineProperty(window, "location", {
    value: {
      origin: "https://suoac.com",
      pathname: "/passengers",
      search: "?page=3",
      get href() {
        return `${this.pathname}${this.search}`;
      },
      set href(url: string) {
        mockLocationHref(url);
      },
    },
    writable: true,
  });
});

describe("isSessionExpiredError", () => {
  it("reconhece Error com mensagem de sessão expirada (caminho de query)", () => {
    expect(isSessionExpiredError(new Error(SESSION_EXPIRED_MESSAGE))).toBe(true);
  });

  it("reconhece a mensagem como string (caminho de mutation/ActionResult)", () => {
    expect(isSessionExpiredError(SESSION_EXPIRED_MESSAGE)).toBe(true);
  });

  it("ignora outros erros e valores vazios", () => {
    expect(isSessionExpiredError(new Error("Outro erro"))).toBe(false);
    expect(isSessionExpiredError("falha qualquer")).toBe(false);
    expect(isSessionExpiredError(null)).toBe(false);
    expect(isSessionExpiredError(undefined)).toBe(false);
  });
});

describe("falha de uma ação", () => {
  it("é reconhecida pelo código, com qualquer texto", () => {
    expect(isSessionExpiredError({ success: false, error: "x", code: SESSION_EXPIRED_CODE })).toBe(true);
    expect(isPasswordChangeRequiredError({ success: false, error: "x", code: PASSWORD_CHANGE_REQUIRED_CODE })).toBe(
      true,
    );
  });

  it("sem código, é reconhecida pelo texto", () => {
    expect(isSessionExpiredError({ success: false, error: SESSION_EXPIRED_MESSAGE })).toBe(true);
    expect(isPasswordChangeRequiredError({ success: false, error: PASSWORD_CHANGE_REQUIRED_MESSAGE })).toBe(true);
  });

  it("de outro tipo não redireciona", () => {
    expect(redirectOnAuthError({ success: false, error: "Saldo excedido", code: "REFUND_EXCEEDED" })).toBe(false);
    expect(mockLocationHref).not.toHaveBeenCalled();
  });
});

describe("redirectToSessionExpired", () => {
  it("redireciona para /login com sessionExpired e returnUrl", () => {
    redirectToSessionExpired();

    expect(mockLocationHref).toHaveBeenCalledWith(
      "https://suoac.com/login?sessionExpired=true&returnUrl=%2Fpassengers%3Fpage%3D3",
    );
  });

  it("dispara apenas uma vez (gate isRedirecting)", () => {
    redirectToSessionExpired();
    redirectToSessionExpired();

    expect(mockLocationHref).toHaveBeenCalledTimes(1);
  });
});

describe("conta trocada ou encerrada em outra aba", () => {
  it("recarrega a tela atual, trava a página na hora e diz o motivo", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToSessionRedirect(listener);

    reloadAsCurrentAccount();

    expect(mockLocationHref).toHaveBeenCalledExactlyOnceWith("https://suoac.com/passengers?page=3");
    expect(document.body.inert).toBe(true);
    expect(listener).toHaveBeenCalledExactlyOnceWith("account-switched");
    unsubscribe();
  });

  it("tira o foco do botão focado, que ainda aceitaria Enter", () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    expect(document.activeElement).toBe(button);

    reloadAsCurrentAccount();

    expect(document.activeElement).toBe(document.body);
    button.remove();
  });

  it("vai para a entrada quando a pessoa saiu, sem dizer que a sessão expirou", () => {
    leaveAfterSignOut();

    expect(mockLocationHref).toHaveBeenCalledExactlyOnceWith("https://suoac.com/login");
  });

  it("não recarrega duas vezes", () => {
    reloadAsCurrentAccount();
    reloadAsCurrentAccount();
    leaveAfterSignOut();

    expect(mockLocationHref).toHaveBeenCalledOnce();
  });
});

describe("isSessionExpiredError em produção", () => {
  it("reconhece pelo digest o erro cuja mensagem o Next trocou", () => {
    const error = Object.assign(new Error("An error occurred"), { digest: SESSION_EXPIRED_DIGEST });

    expect(isSessionExpiredError(error)).toBe(true);
    expect(isSessionExpiredError(Object.assign(new Error("An error occurred"), { digest: "123" }))).toBe(false);
  });
});

describe("isPasswordChangeRequiredError", () => {
  it("reconhece a mensagem de troca obrigatória (Error e string)", () => {
    expect(isPasswordChangeRequiredError(new Error(PASSWORD_CHANGE_REQUIRED_MESSAGE))).toBe(true);
    expect(isPasswordChangeRequiredError(PASSWORD_CHANGE_REQUIRED_MESSAGE)).toBe(true);
  });

  it("ignora outros erros", () => {
    expect(isPasswordChangeRequiredError(new Error(SESSION_EXPIRED_MESSAGE))).toBe(false);
    expect(isPasswordChangeRequiredError("Forbidden")).toBe(false);
    expect(isPasswordChangeRequiredError(null)).toBe(false);
  });
});

describe("redirectToPasswordChangeRequired", () => {
  it("redireciona para /change-password", () => {
    redirectToPasswordChangeRequired();

    expect(mockLocationHref).toHaveBeenCalledWith("https://suoac.com/change-password");
  });

  it("compartilha o gate com o redirect de sessão (dispara uma vez)", () => {
    redirectToPasswordChangeRequired();
    redirectToSessionExpired();

    expect(mockLocationHref).toHaveBeenCalledTimes(1);
  });
});

describe("redirectOnAuthError", () => {
  it("leva ao login quando a sessão expirou", () => {
    expect(redirectOnAuthError(SESSION_EXPIRED_MESSAGE)).toBe(true);

    expect(mockLocationHref).toHaveBeenCalledWith(
      "https://suoac.com/login?sessionExpired=true&returnUrl=%2Fpassengers%3Fpage%3D3",
    );
  });

  it("leva à troca de senha quando ela é obrigatória", () => {
    expect(redirectOnAuthError(new Error(PASSWORD_CHANGE_REQUIRED_MESSAGE))).toBe(true);

    expect(mockLocationHref).toHaveBeenCalledWith("https://suoac.com/change-password");
  });

  it("deixa os outros erros com quem chama, sem redirecionar", () => {
    expect(redirectOnAuthError("Transição inválida")).toBe(false);
    expect(redirectOnAuthError(undefined)).toBe(false);

    expect(mockLocationHref).not.toHaveBeenCalled();
  });
});

describe("subscribeToSessionRedirect", () => {
  it("notifica o listener quando o redirect dispara", () => {
    const listener = vi.fn();
    subscribeToSessionRedirect(listener);

    redirectToSessionExpired();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("não notifica chamadas bloqueadas pelo gate", () => {
    const listener = vi.fn();
    subscribeToSessionRedirect(listener);

    redirectToSessionExpired();
    redirectToSessionExpired();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("não notifica após o unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToSessionRedirect(listener);

    unsubscribe();
    redirectToSessionExpired();

    expect(listener).not.toHaveBeenCalled();
  });
});
