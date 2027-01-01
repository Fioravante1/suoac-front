import { describe, expect, it } from "vitest";

import { toActionFailure } from "./action-failure";

describe("toActionFailure", () => {
  it("preserva a mensagem, o status e o campo e o código do corpo do erro", () => {
    const error = Object.assign(new Error("Já existe um dia nesta data."), {
      status: 409,
      body: { message: "Já existe um dia nesta data.", field: "date", code: "DAY_EXISTS" },
    });

    expect(toActionFailure(error, { failureMessage: "Falhou.", withFieldErrors: true })).toEqual({
      success: false,
      error: "Já existe um dia nesta data.",
      status: 409,
      field: "date",
      code: "DAY_EXISTS",
    });
  });

  it("preserva a lista de campos recusados e ignora itens malformados", () => {
    const error = Object.assign(new Error("Campos não editáveis."), {
      status: 422,
      body: {
        field: "title",
        code: "EVENT_FIELD_NOT_EDITABLE",
        fields: [
          { field: "title", message: "Não editável." },
          { field: 3 },
          { field: "venue", message: "Não editável." },
        ],
      },
    });

    expect(toActionFailure(error, { failureMessage: "Falhou.", withFieldErrors: true })).toMatchObject({
      field: "title",
      code: "EVENT_FIELD_NOT_EDITABLE",
      fields: [
        { field: "title", message: "Não editável." },
        { field: "venue", message: "Não editável." },
      ],
    });
  });

  it("devolve só a mensagem quando o erro não tem status nem campo", () => {
    expect(toActionFailure(new Error("Network error"), { failureMessage: "Falhou.", withFieldErrors: true })).toEqual({
      success: false,
      error: "Network error",
    });
  });

  it("usa a mensagem de reserva quando o erro não é um Error ou vem sem texto", () => {
    expect(toActionFailure("boom", { failureMessage: "Falhou.", withFieldErrors: true })).toEqual({
      success: false,
      error: "Falhou.",
    });
    expect(toActionFailure(new Error(""), { failureMessage: "Falhou.", withFieldErrors: true })).toEqual({
      success: false,
      error: "Falhou.",
    });
  });
});
