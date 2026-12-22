import { describe, expect, it } from "vitest";

import { FIELD_LOCK_HINTS } from "../event-form-rules";

import { placeEventFormError } from "./event-form-error";

describe("placeEventFormError", () => {
  it("leva o campo que a API aponta ao campo, com a mensagem dela", () => {
    expect(
      placeEventFormError({ error: "A assembleia deve ter exatamente 1 dia.", status: 422, field: "days" }, "event"),
    ).toEqual({
      fieldErrors: [{ target: "days", message: "A assembleia deve ter exatamente 1 dia." }],
      generalMessage: null,
    });
  });

  it.each(["days", "days.2.date", "days[1].departureTime", "endDate", "date"])(
    "leva o campo %s à lista de dias",
    (field) => {
      expect(placeEventFormError({ error: "Erro.", status: 409, field }, "event").fieldErrors[0]?.target).toBe("days");
    },
  );

  it("leva a data repetida do 409 de POST days (field date) à lista de dias", () => {
    expect(placeEventFormError({ error: "Já existe um dia nesta data.", status: 409, field: "date" }, "days")).toEqual({
      fieldErrors: [{ target: "days", message: "Já existe um dia nesta data." }],
      generalMessage: null,
    });
  });

  const notEditable = {
    error: "Campos não editáveis no status CLOSED: title, ticketPrice",
    status: 422,
    code: "EVENT_FIELD_NOT_EDITABLE",
    field: "title",
    fields: [
      { field: "title", message: "Campo não editável no status CLOSED" },
      { field: "ticketPrice", message: "Campo não editável no status CLOSED" },
    ],
  };

  it("marca cada campo de um campo travado pelo status, com o texto do formulário", () => {
    const placement = placeEventFormError(notEditable, "event");

    expect(placement.fieldErrors).toEqual([
      { target: "title", message: FIELD_LOCK_HINTS.status },
      { target: "ticketPrice", message: FIELD_LOCK_HINTS.status },
    ]);
    expect(placement.generalMessage).toBeNull();
  });

  it("não depende da ordem de fields nem repete o campo", () => {
    const placement = placeEventFormError(
      { ...notEditable, field: "title", fields: [...notEditable.fields].reverse().concat(notEditable.fields[0]) },
      "event",
    );

    expect(placement.fieldErrors.map((item) => item.target).sort()).toEqual(["ticketPrice", "title"]);
  });

  it("não expõe o status cru nem a frase genérica da API", () => {
    const placement = placeEventFormError(notEditable, "event");
    const texts = [placement.generalMessage, ...placement.fieldErrors.map((item) => item.message)].join(" ");

    expect(texts).not.toMatch(/CLOSED|Campo não editável/);
  });

  it("marca os dois prazos do 403 de papel restrito com a dica do coordenador", () => {
    const placement = placeEventFormError(
      {
        error: "Apenas o Coordenador do arranjo de ônibus no circuito pode editar este campo",
        status: 403,
        code: "EVENT_FIELD_ROLE_RESTRICTED",
        field: "registrationDeadline",
        fields: [
          {
            field: "registrationDeadline",
            message: "Apenas o Coordenador do arranjo de ônibus no circuito pode editar este campo",
          },
          {
            field: "paymentDeadline",
            message: "Apenas o Coordenador do arranjo de ônibus no circuito pode editar este campo",
          },
        ],
      },
      "event",
    );

    expect(placement.fieldErrors).toEqual([
      { target: "registrationDeadline", message: FIELD_LOCK_HINTS.coordinator },
      { target: "paymentDeadline", message: FIELD_LOCK_HINTS.coordinator },
    ]);
    expect(placement.generalMessage).toBeNull();
  });

  it("ignora o campo travado que o formulário não tem, e usa o aviso geral se nenhum couber", () => {
    const onlyAddress = {
      ...notEditable,
      field: "address",
      fields: [{ field: "address", message: "Campo não editável no status CLOSED" }],
    };

    expect(placeEventFormError(onlyAddress, "event")).toEqual({
      fieldErrors: [],
      generalMessage: FIELD_LOCK_HINTS.status,
    });
    expect(
      placeEventFormError(
        { ...notEditable, fields: [...notEditable.fields, { field: "address", message: "x" }] },
        "event",
      ).fieldErrors,
    ).toHaveLength(2);
  });

  it("em outros códigos com vários campos, o primeiro vai ao campo e os demais ao aviso geral", () => {
    expect(
      placeEventFormError(
        {
          error: "Dados inválidos.",
          status: 422,
          field: "title",
          fields: [
            { field: "title", message: "O nome é curto demais." },
            { field: "venue", message: "O local é obrigatório." },
          ],
        },
        "event",
      ),
    ).toEqual({
      fieldErrors: [{ target: "title", message: "O nome é curto demais." }],
      generalMessage: "O local é obrigatório.",
    });
  });

  it("leva o 403 sem campo ao aviso geral, mesmo numa chamada de dia", () => {
    expect(placeEventFormError({ error: "Sem permissão.", status: 403 }, "days")).toEqual({
      fieldErrors: [],
      generalMessage: "Sem permissão.",
    });
  });

  it("leva o código de status inválido ao aviso geral, em qualquer chamada", () => {
    const failure = { error: "O evento não aceita mais dias.", status: 422, code: "EVENT_STATUS_INVALID" };
    const expected = { fieldErrors: [], generalMessage: "O evento não aceita mais dias." };

    expect(placeEventFormError(failure, "days")).toEqual(expected);
    expect(placeEventFormError(failure, "event")).toEqual(expected);
  });

  it("sem campo nem código, a chamada decide: dias na lista de dias, evento no aviso geral", () => {
    expect(placeEventFormError({ error: "Dia cancelado.", status: 422 }, "days")).toEqual({
      fieldErrors: [{ target: "days", message: "Dia cancelado." }],
      generalMessage: null,
    });
    expect(placeEventFormError({ error: "O evento não pode mais ser alterado.", status: 422 }, "event")).toEqual({
      fieldErrors: [],
      generalMessage: "O evento não pode mais ser alterado.",
    });
  });

  it("não lê a mensagem: o 400 do ValidationPipe, sem campo estruturado, vai ao aviso geral", () => {
    expect(
      placeEventFormError({ error: "ticketPrice must be a number, title must be longer", status: 400 }, "event"),
    ).toEqual({ fieldErrors: [], generalMessage: "ticketPrice must be a number, title must be longer" });
  });

  it("ignora um campo que o formulário não tem", () => {
    expect(placeEventFormError({ error: "Erro.", status: 422, field: "circuitId" }, "event").fieldErrors).toEqual([]);
  });

  it.each(["EVENT_CONGREGATIONS_REQUIRED", "CONGREGATION_HAS_ENROLLMENTS"])(
    "leva o erro 422 %s ao campo congregationIds",
    (code) => {
      expect(
        placeEventFormError(
          { error: "Não é possível remover congregação com inscritos.", status: 422, code, field: "congregationIds" },
          "event",
        ),
      ).toEqual({
        fieldErrors: [{ target: "congregationIds", message: "Não é possível remover congregação com inscritos." }],
        generalMessage: null,
      });
    },
  );
});
