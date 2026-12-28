import { createRef, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FRIDAY, SATURDAY, SUNDAY } from "../../occupancy-testing";

import { EventOccupancyDetails } from "./event-occupancy";

const mocks = vi.hoisted(() => ({ isPanelDesktop: true }));

vi.mock("@/shared/lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib")>()),
  useIsPanelDesktop: () => mocks.isPanelDesktop,
}));
vi.mock("../without-seat-dialog", () => ({
  WithoutSeatDialog: ({ day, onAddBus }: { day: { id: string }; onAddBus?: () => void }) => (
    <div role="dialog" aria-label={`Sem poltrona ${day.id}`}>
      <button type="button" onClick={onAddBus}>
        Adicionar pela lista
      </button>
    </div>
  ),
}));

function renderDetails(props: Partial<ComponentProps<typeof EventOccupancyDetails>> = {}) {
  const occupancy = { days: [FRIDAY, SATURDAY, SUNDAY] };
  const sectionRef = createRef<HTMLElement>();
  render(
    <EventOccupancyDetails
      sectionRef={sectionRef}
      eventId="event-1"
      occupancy={occupancy}
      titleId="title"
      canAddBus
      {...props}
    />,
  );

  return { sectionRef };
}

describe("EventOccupancyDetails", () => {
  beforeEach(() => {
    mocks.isPanelDesktop = true;
  });

  it("no desktop, pagina de quatro em quatro e volta ao início ao filtrar", () => {
    renderDetails();
    expect(screen.getAllByRole("img")).toHaveLength(4);

    fireEvent.click(screen.getByRole("button", { name: "Próximos ônibus" }));
    expect(screen.getByRole("img", { name: /Ônibus 5:/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lotados 4" }));
    expect(screen.getByText("1–4 de 4")).toBeInTheDocument();
  });

  it("no celular, põe todos os ônibus no carrossel e leva à tela Ônibus", () => {
    mocks.isPanelDesktop = false;
    renderDetails();

    expect(screen.getAllByRole("img")).toHaveLength(6);
    expect(screen.queryByRole("button", { name: "Próximos ônibus" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todos os ônibus" })).toBeInTheDocument();
  });

  it("troca o conteúdo ao trocar de dia", () => {
    renderDetails();

    fireEvent.click(screen.getByRole("button", { name: /Domingo/ }));

    expect(screen.getByRole("heading", { name: "Nenhum ônibus no domingo" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText("Ocupado")).not.toBeInTheDocument();
  });

  it("num evento de um dia, diz o dia no título em vez de mostrar o seletor", () => {
    renderDetails({ occupancy: { days: [FRIDAY] } });

    expect(screen.queryByRole("group", { name: "Dia do evento" })).not.toBeInTheDocument();
    expect(screen.getByText("Sexta-feira, 23/10 · 6 ônibus de 46 lugares")).toBeInTheDocument();
  });

  it("avisa quando o evento não tem dias", () => {
    renderDetails({ occupancy: { days: [] } });

    expect(screen.getByText("Este evento ainda não tem dias de viagem.")).toBeInTheDocument();
  });

  it("abre a lista do dia e, ao adicionar por ela, fecha e informa o dia e para onde o foco volta", () => {
    const onAddBus = vi.fn();
    const { sectionRef } = renderDetails({ onAddBus });
    fireEvent.click(screen.getByRole("button", { name: /Sábado/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ver passageiros" }));
    expect(screen.getByRole("dialog", { name: "Sem poltrona saturday" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Adicionar pela lista" }));

    expect(onAddBus).toHaveBeenCalledWith("saturday", sectionRef);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ao adicionar pelo resumo do dia, informa para onde o foco volta, porque o botão pode sumir", () => {
    const onAddBus = vi.fn();
    const { sectionRef } = renderDetails({ onAddBus, occupancy: { days: [SATURDAY] } });

    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));

    expect(onAddBus).toHaveBeenCalledWith("saturday", sectionRef);
  });

  it("com lugares de sobra, ainda deixa adicionar pelo título, no dia escolhido", () => {
    const onAddBus = vi.fn();
    renderDetails({ onAddBus });
    const button = screen.getByRole("button", { name: /^Adicionar ônibus, Sexta/ });

    fireEvent.click(button);

    expect(onAddBus).toHaveBeenCalledExactlyOnceWith("friday", { current: button });
  });

  it("não oferece o botão do título no dia sem ônibus, nem quando o evento não aceita mais", () => {
    renderDetails({ onAddBus: vi.fn(), occupancy: { days: [SUNDAY] } });
    expect(screen.getAllByRole("button", { name: /Adicionar ônibus/ })).toHaveLength(1);

    cleanup();
    renderDetails({ onAddBus: vi.fn(), canAddBus: false });
    expect(screen.queryByRole("button", { name: /Adicionar ônibus/ })).not.toBeInTheDocument();
  });

  it("ao abrir um ônibus, informa para onde o foco volta se ele sair do filtro", () => {
    const onSelectBus = vi.fn();
    const { sectionRef } = renderDetails({ onSelectBus, occupancy: { days: [SATURDAY] } });

    fireEvent.click(screen.getByRole("button", { name: /ônibus 2/i }));

    expect(onSelectBus).toHaveBeenCalledWith("bus-2", sectionRef);
  });

  it("leva o foco ao filtro Todos ao limpar um filtro vazio", () => {
    renderDetails({ occupancy: { days: [SATURDAY] } });
    fireEvent.click(screen.getByRole("button", { name: "Com vagas 0" }));

    fireEvent.click(screen.getByRole("button", { name: "Ver todos os ônibus" }));

    expect(screen.getByRole("button", { name: "Todos 2" })).toHaveFocus();
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });
});
