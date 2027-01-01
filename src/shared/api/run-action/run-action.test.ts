import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiUnavailableError, HttpError } from "@/shared/api/http-client/http-client";
import { WRITE_TIMEOUT_MESSAGE } from "@/shared/api/request-timeout";
import { PASSWORD_CHANGE_REQUIRED_MESSAGE, SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";

import { runAction } from "./run-action";

const handler = vi.fn();
const schema = z.object({ id: z.string().min(1, "Evento inválido.") });

function run(input: unknown = { id: "e1" }, options: { withFieldErrors?: boolean } = {}) {
  return runAction({ schema, input, handler, failureMessage: "Não foi possível salvar.", ...options });
}

describe("runAction", () => {
  beforeEach(() => {
    handler.mockReset();
  });

  it("executa com a entrada validada, sem os campos que o esquema não conhece", async () => {
    handler.mockResolvedValue({ saved: true });

    expect(await run({ id: "e1", extra: "x" })).toEqual({ success: true, data: { saved: true } });
    expect(handler).toHaveBeenCalledWith({ id: "e1" });
  });

  it("recusa a entrada inválida com a mensagem do esquema, sem executar", async () => {
    expect(await run({ id: "" })).toEqual({ success: false, error: "Evento inválido." });
    expect(handler).not.toHaveBeenCalled();
  });

  it("devolve a mensagem e o código da recusa da API, sem os campos", async () => {
    handler.mockRejectedValue(
      new HttpError(409, "Poltrona ocupada.", { code: "SEAT_TAKEN", field: "seatNumber", remainingAttempts: 2 }),
    );

    expect(await run()).toEqual({ success: false, error: "Poltrona ocupada.", code: "SEAT_TAKEN" });
  });

  it("inclui status e campos para a ação que os pede", async () => {
    handler.mockRejectedValue(new HttpError(422, "Título inválido.", { field: "title" }));

    expect(await run(undefined, { withFieldErrors: true })).toEqual({
      success: false,
      error: "Título inválido.",
      status: 422,
      field: "title",
    });
  });

  it.each([
    ["sessão expirada", new HttpError(401, SESSION_EXPIRED_MESSAGE), "SESSION_EXPIRED"],
    [
      "troca de senha obrigatória",
      new HttpError(403, PASSWORD_CHANGE_REQUIRED_MESSAGE, {}),
      "PASSWORD_CHANGE_REQUIRED",
    ],
    ["API sem resposta", new ApiUnavailableError(504, WRITE_TIMEOUT_MESSAGE), "API_UNAVAILABLE"],
  ])("identifica por código: %s", async (_, error, code) => {
    handler.mockRejectedValue(error);

    expect(await run()).toEqual({ success: false, error: error.message, code });
  });

  it("não repete a chamada que falhou", async () => {
    handler.mockRejectedValue(new ApiUnavailableError(504, WRITE_TIMEOUT_MESSAGE));

    await run();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("usa a mensagem de reserva quando a falha não traz texto", async () => {
    handler.mockRejectedValue("rede");

    expect(await run()).toEqual({ success: false, error: "Não foi possível salvar." });
  });

  it("deixa a ação escolher a mensagem de todos os erros", async () => {
    handler.mockRejectedValue(new Error("detalhe interno"));

    expect(await runAction({ schema, input: { id: "e1" }, handler, failureMessage: () => "Confira antes." })).toEqual({
      success: false,
      error: "Confira antes.",
    });
  });

  it("deixa passar o redirecionamento do Next", async () => {
    handler.mockImplementation(async () => redirect("/dashboard"));

    await expect(run()).rejects.toMatchObject({ digest: expect.stringMatching(/^NEXT_REDIRECT/) });
  });
});
