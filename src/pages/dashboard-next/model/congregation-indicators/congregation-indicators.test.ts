import { describe, expect, it } from "vitest";

import { CONGREGATION_DASHBOARD } from "../../overview-testing";

import {
  getCongregationPaidIndicator,
  getCongregationPassengersIndicator,
  getCongregationPendingIndicator,
  getFreeSeatsIndicator,
} from "./congregation-indicators";

const [friday, saturday, sunday] = CONGREGATION_DASHBOARD.days;

/** A moeda e os dias usam espaço inseparável. */
function plain(text: string): string {
  return text.replace(/\u00a0/g, " ");
}

describe("inscritos", () => {
  it("separa por dia", () => {
    const { value, detail } = getCongregationPassengersIndicator(CONGREGATION_DASHBOARD);

    expect(value).toBe("64");
    expect(plain(detail)).toBe("Sex 62 · Sáb 64 · Dom 51");
  });

  it("não repete o total em evento de um dia", () => {
    const dashboard = { ...CONGREGATION_DASHBOARD, days: [{ ...saturday, passengers: null }] };

    expect(getCongregationPassengersIndicator(dashboard)).toMatchObject({ value: "64", detail: "" });
  });

  it("explica o zero", () => {
    const dashboard = { ...CONGREGATION_DASHBOARD, totalPassengers: 0 };

    expect(getCongregationPassengersIndicator(dashboard)).toMatchObject({
      value: "0",
      detail: "Ninguém inscrito ainda",
    });
  });
});

describe("pagamento", () => {
  it("mostra o percentual e quanto falta", () => {
    const paid = getCongregationPaidIndicator(CONGREGATION_DASHBOARD);
    const pending = getCongregationPendingIndicator(CONGREGATION_DASHBOARD);

    expect(paid.value).toBe("78%");
    expect(plain(paid.detail)).toBe("R$ 4.990 de R$ 6.400");
    expect(pending).toMatchObject({ value: "14", tone: "critical" });
    expect(plain(pending.detail)).toBe("pessoas · R$ 1.410");
  });

  it("não dá por quitado enquanto alguém deve", () => {
    const dashboard = {
      ...CONGREGATION_DASHBOARD,
      totalExpected: "80.00",
      totalOutstanding: "40.00",
      pendingPassengers: 1,
    };

    expect(getCongregationPaidIndicator(dashboard).value).toBe("50%");
    expect(plain(getCongregationPaidIndicator(dashboard).detail)).toBe("R$ 40 de R$ 80");
    expect(plain(getCongregationPendingIndicator(dashboard).detail)).toBe("pessoa · R$ 40");
  });

  it("não inventa percentual nem dívida sem valor a receber", () => {
    const free = {
      ...CONGREGATION_DASHBOARD,
      totalExpected: "0.00",
      totalOutstanding: "0.00",
      pendingPassengers: 3,
    };

    expect(getCongregationPaidIndicator(free)).toMatchObject({ value: "—", detail: "Nada a receber ainda" });
    expect(getCongregationPendingIndicator(free)).toMatchObject({ value: "0", tone: "default" });
  });
});

describe("lugares livres no circuito", () => {
  it("mostra o dia com menos lugares e ignora o que não tem ônibus", () => {
    expect(getFreeSeatsIndicator(CONGREGATION_DASHBOARD, true)).toMatchObject({ value: "24", detail: "no sábado" });
  });

  it("leva o circuito para a linha de apoio fora do desktop", () => {
    expect(getFreeSeatsIndicator(CONGREGATION_DASHBOARD, false)).toMatchObject({
      label: "Lugares livres",
      detail: "no sábado, no circuito",
    });
  });

  it("diz que está lotado com 0, e que não há ônibus sem número nenhum", () => {
    const full = { ...CONGREGATION_DASHBOARD, days: [{ ...friday, freeSeats: 0 }, saturday] };
    const withoutBuses = { ...CONGREGATION_DASHBOARD, days: [sunday] };

    expect(getFreeSeatsIndicator(full, true)).toMatchObject({ value: "0", detail: "na sexta-feira" });
    expect(getFreeSeatsIndicator(withoutBuses, true)).toMatchObject({ value: "—", detail: "Nenhum ônibus cadastrado" });
  });
});
