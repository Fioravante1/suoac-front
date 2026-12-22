import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { buildCreateDefaultValues, buildEmptyDay, buildEventFormPreview, type EventFormValues } from "../../model";

import { EventPreviewPanel } from "./event-preview-panel";

const filled: EventFormValues = {
  ...buildCreateDefaultValues(),
  title: "Assembleia de Circuito",
  venue: "Salão de Assembleias",
  ticketPrice: "40",
  registrationDeadline: "2026-10-12",
  paymentDeadline: "2026-10-19",
  days: [buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay({ date: "2026-10-24" })],
};

describe("EventPreviewPanel", () => {
  it("mostra nome, local, dias, visibilidade e o valor por pessoa", () => {
    render(<EventPreviewPanel preview={buildEventFormPreview(filled, 24)} />);

    expect(screen.getByText("Assembleia de Circuito")).toBeInTheDocument();
    expect(screen.getByText("Salão de Assembleias")).toBeInTheDocument();
    expect(screen.getByText("Visível para todas as 24 congregações")).toBeInTheDocument();
    const tiles = within(screen.getByRole("list", { name: "Dias do evento" })).getAllByRole("listitem");
    expect(tiles).toHaveLength(2);
    expect(screen.getByText("Valor por pessoa").nextElementSibling).toHaveTextContent(/R\$\s80,00/);
  });

  it("conta os quatro itens prontos e deixa apenas ônibus em breve", () => {
    render(<EventPreviewPanel preview={buildEventFormPreview(filled, 24)} />);

    const checklist = screen.getByRole("region", { name: "Pronto para publicar" });

    expect(within(checklist).getByText("4 de 4")).toBeInTheDocument();
    expect(within(checklist).getByText("Congregações participantes")).toBeInTheDocument();
    expect(within(checklist).getByText("Todas, inclusive as criadas depois")).toBeInTheDocument();
    expect(within(checklist).getByText("Ônibus por dia")).toBeInTheDocument();
    expect(within(checklist).getAllByText("Em breve")).toHaveLength(1);
  });

  it("mostra o formulário vazio com congregações prontas por padrão e desmarca quando zero selecionadas", () => {
    const { rerender } = render(<EventPreviewPanel preview={buildEventFormPreview(buildCreateDefaultValues(), 24)} />);

    expect(screen.getByText("Nome do evento")).toBeInTheDocument();
    expect(screen.getByText("1 de 4")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Dias do evento" })).not.toBeInTheDocument();

    rerender(
      <EventPreviewPanel
        preview={buildEventFormPreview({ ...filled, allCongregations: false, congregationIds: [] }, 24)}
      />,
    );

    expect(screen.getByText("Nenhuma congregação vai ver o evento")).toBeInTheDocument();
    expect(screen.getByText("3 de 4")).toBeInTheDocument();
    expect(screen.getByText("Marque pelo menos uma")).toBeInTheDocument();
  });
});
