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
  it("mostra nome, local, dias e o valor por pessoa", () => {
    render(<EventPreviewPanel preview={buildEventFormPreview(filled)} />);

    expect(screen.getByText("Assembleia de Circuito")).toBeInTheDocument();
    expect(screen.getByText("Salão de Assembleias")).toBeInTheDocument();
    const tiles = within(screen.getByRole("list", { name: "Dias do evento" })).getAllByRole("listitem");
    expect(tiles).toHaveLength(2);
    expect(screen.getByText("Valor por pessoa").nextElementSibling).toHaveTextContent(/R\$\s80,00/);
  });

  it("conta os itens prontos e deixa ônibus e congregações em breve", () => {
    render(<EventPreviewPanel preview={buildEventFormPreview(filled)} />);

    const checklist = screen.getByRole("region", { name: "Pronto para publicar" });

    expect(within(checklist).getByText("3 de 3")).toBeInTheDocument();
    expect(within(checklist).getByText("Ônibus por dia")).toBeInTheDocument();
    expect(within(checklist).getAllByText("Em breve")).toHaveLength(2);
  });

  it("mostra o formulário vazio com o nome de exemplo e tudo pendente", () => {
    render(<EventPreviewPanel preview={buildEventFormPreview(buildCreateDefaultValues())} />);

    expect(screen.getByText("Nome do evento")).toBeInTheDocument();
    expect(screen.getByText("0 de 3")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Dias do evento" })).not.toBeInTheDocument();
  });
});
