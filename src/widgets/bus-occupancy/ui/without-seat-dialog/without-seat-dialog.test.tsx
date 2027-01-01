import type { ComponentProps } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/api";

import { SATURDAY } from "../../occupancy-testing";

import { WithoutSeatDialog } from "./without-seat-dialog";

const mocks = vi.hoisted(() => ({ fetchPassengersWithoutSeat: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: mocks.fetchPassengersWithoutSeat,
}));

function page(number: number, names: string[]) {
  return {
    data: names.map((name) => ({
      eventPassengerId: name,
      name,
      congregationName: "Jardim das Flores",
      registeredAt: "2026-10-02T22:40:00.000Z",
    })),
    meta: { total: 21, page: number, limit: 20, totalPages: 2 },
  };
}

function renderDialog(props: Partial<ComponentProps<typeof WithoutSeatDialog>> = {}) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <WithoutSeatDialog eventId="event-1" day={SATURDAY} canAddBus onClose={onClose} {...props} />
    </QueryClientProvider>,
  );

  return { onClose };
}

describe("WithoutSeatDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // O jsdom não implementa a rolagem.
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("lista por ordem de inscrição, com a data no fuso de São Paulo", async () => {
    mocks.fetchPassengersWithoutSeat.mockResolvedValue(page(1, ["Ana Souza", "Bruno Lima"]));
    renderDialog();

    const item = (await screen.findByText("Ana Souza")).closest("li")!;

    expect(screen.getByRole("dialog", { name: "Sem poltrona · Sábado" })).toBeInTheDocument();
    expect(screen.getByText("21 passageiros, por ordem de inscrição")).toBeInTheDocument();
    expect(within(item).getByText("1")).toBeInTheDocument();
    expect(within(item).getByText("Jardim das Flores")).toBeInTheDocument();
    expect(within(item).getByText("02/10, 19:40")).toBeInTheDocument();
    expect(mocks.fetchPassengersWithoutSeat).toHaveBeenCalledWith(
      "/api/events/event-1/days/saturday/passengers-without-seat?page=1",
    );
  });

  it("continua a numeração na página seguinte", async () => {
    mocks.fetchPassengersWithoutSeat.mockImplementation(async (path: string) =>
      path.endsWith("page=1") ? page(1, ["Ana Souza"]) : page(2, ["Zeca Prado"]),
    );
    renderDialog();
    await screen.findByText("Ana Souza");

    fireEvent.click(screen.getByRole("button", { name: /próxima/i }));

    // A página anterior continua à vista, e o foco não se perde com o botão desabilitado.
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Lista de espera" })).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    const item = (await screen.findByText("Zeca Prado")).closest("li")!;
    expect(within(item).getByText("21")).toBeInTheDocument();
  });

  it("mostra a falha no próprio diálogo e tenta de novo", async () => {
    mocks.fetchPassengersWithoutSeat.mockRejectedValueOnce(new Error("Falha de rede"));
    mocks.fetchPassengersWithoutSeat.mockResolvedValue(page(1, ["Ana Souza"]));
    renderDialog();

    fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("Ana Souza")).toBeInTheDocument();
  });

  it("recua para a última página quando a fila encolhe, sem dizer que ninguém espera", async () => {
    mocks.fetchPassengersWithoutSeat.mockResolvedValueOnce(page(1, ["Ana Souza"]));
    renderDialog();
    await screen.findByText("Ana Souza");
    const shrunk = { total: 1, limit: 20, totalPages: 1 };
    mocks.fetchPassengersWithoutSeat.mockImplementation(async (path: string) =>
      path.endsWith("page=1")
        ? { data: page(1, ["Bruno Lima"]).data, meta: { ...shrunk, page: 1 } }
        : { data: [], meta: { ...shrunk, page: 2 } },
    );

    fireEvent.click(screen.getByRole("button", { name: /próxima/i }));

    expect(await screen.findByText("Bruno Lima")).toBeInTheDocument();
    expect(screen.getByText("1 passageiro, por ordem de inscrição")).toBeInTheDocument();
    expect(screen.queryByText(/já têm poltrona/)).not.toBeInTheDocument();
  });

  it("diz quando ninguém mais espera poltrona", async () => {
    mocks.fetchPassengersWithoutSeat.mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
    });
    renderDialog();

    expect(await screen.findByText("Todos os passageiros deste dia já têm poltrona.")).toBeInTheDocument();
  });

  it("fecha pelo rodapé e só oferece ônibus a quem pode adicionar", () => {
    mocks.fetchPassengersWithoutSeat.mockReturnValue(new Promise(() => {}));
    const { onClose } = renderDialog({ canAddBus: false });

    expect(screen.queryByRole("button", { name: /Adicionar ônibus/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Fechar" }).at(-1)!);

    expect(onClose).toHaveBeenCalled();
  });
});
