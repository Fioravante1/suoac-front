import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OCCUPANCY_DAY_STATUSES, type EventDayOccupancy } from "@/entities/bus";

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  refetch: vi.fn(),
  query: {} as Record<string, unknown>,
  useQuery: vi.fn(),
}));

vi.mock("../../api", () => ({ useAddBusesMutation: () => ({ mutateAsync: mocks.mutateAsync }) }));
vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  useQuery: (options: unknown) => {
    mocks.useQuery(options);
    return mocks.query;
  },
}));

import { AddBusesDialog } from "./add-buses-dialog";

function buildDay(id: string, date: string, overrides: Partial<EventDayOccupancy> = {}): EventDayOccupancy {
  return {
    id,
    date: `${date}T00:00:00.000Z`,
    status: OCCUPANCY_DAY_STATUSES.ACTIVE,
    departureTime: "06:30",
    returnTime: "18:30",
    passengers: 23,
    capacity: 46,
    occupied: 23,
    free: 23,
    withoutSeat: 0,
    buses: [{ id: `${id}-bus`, number: 1, label: null, capacity: 46, occupiedSeats: [] }],
    ...overrides,
  };
}

const friday = buildDay("fri", "2026-10-23");
const saturday = buildDay("sat", "2026-10-24");
const cancelledSunday = buildDay("sun", "2026-10-25", { status: OCCUPANCY_DAY_STATUSES.CANCELLED });

function showDays(days: EventDayOccupancy[]) {
  Element.prototype.scrollIntoView = vi.fn();
  mocks.query = {
    data: { days },
    isError: false,
    isFetching: false,
    isPaused: false,
    isFetchedAfterMount: true,
    refetch: mocks.refetch,
  };
}

function getForm(): HTMLFormElement {
  return screen.getByRole("dialog").querySelector("form") as HTMLFormElement;
}

describe("AddBusesDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    showDays([friday, saturday, cancelledSunday]);
    mocks.mutateAsync.mockResolvedValue({ success: true, data: 1 });
  });

  it("sem dia escolhido, não deixa salvar nem com Enter no campo", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    fireEvent.click(screen.getByRole("checkbox", { name: /Sexta/ }));

    expect(screen.getByRole("button", { name: "Adicionar" })).toBeDisabled();
    fireEvent.submit(getForm());
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it("sem dia inicial, abre com todos os dias ativos marcados, e eles podem ser desmarcados", async () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);
    const day = screen.getByRole("checkbox", { name: /Sexta/ });

    await waitFor(() => expect(day).toBeChecked());
    expect(screen.getByRole("checkbox", { name: /Sábado/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Domingo/ })).not.toBeChecked();
    fireEvent.click(day);
    expect(day).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Adicionar 1 ônibus" })).toBeInTheDocument();
  });

  it("mostra o total no botão e a prévia dos dias escolhidos", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);

    expect(screen.getByRole("checkbox", { name: /Sexta/ })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: /Sábado/ }));
    fireEvent.click(screen.getByRole("button", { name: "Aumentar a quantidade" }));

    expect(screen.getByRole("button", { name: "Adicionar 4 ônibus" })).toBeEnabled();
    expect(screen.getByText("+92 lugares por dia")).toBeInTheDocument();
    const [firstRow] = within(screen.getByRole("list", { name: "Como fica cada dia" })).getAllByRole("listitem");
    expect(firstRow).toHaveTextContent(/Sex.*1.*3 ônibus.*16%/);
  });

  it("limita a quantidade de 1 a 50", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    const increase = screen.getByRole("button", { name: "Aumentar a quantidade" });

    expect(screen.getByRole("button", { name: "Diminuir a quantidade" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Quantidade" }), { target: { value: "49" } });
    fireEvent.click(increase);

    expect(increase).toBeDisabled();
    expect(screen.getByRole("button", { name: "Adicionar 50 ônibus" })).toBeInTheDocument();
  });

  it("envia a quantidade digitada", async () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    fireEvent.change(screen.getByRole("textbox", { name: "Quantidade" }), { target: { value: "4" } });

    expect(screen.getByText("+184 lugares por dia")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar 4 ônibus" }));

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledWith({ eventDayIds: ["fri"], quantity: 4 }));
  });

  it.each(["0", "51"])("com %s digitado, avisa o limite e não envia", (value) => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    const field = screen.getByRole("textbox", { name: "Quantidade" });
    fireEvent.change(field, { target: { value } });

    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription("De 1 a 50 ônibus por dia de cada vez.");
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeDisabled();
    fireEvent.submit(getForm());
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it("deixa apagar o número para digitar outro, e volta a 1 se sair com o campo vazio", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    const field = screen.getByRole("textbox", { name: "Quantidade" });

    fireEvent.change(field, { target: { value: "" } });
    expect(field).toHaveValue("");
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeDisabled();

    fireEvent.blur(field);
    expect(field).toHaveValue("1");
  });

  it("não deixa escolher o dia cancelado, nem quando ele vem como dia inicial", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="sun" />);
    const sunday = screen.getByRole("checkbox", { name: /Domingo.*Dia cancelado/ });

    expect(sunday).toBeDisabled();
    expect(sunday).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeDisabled();
  });

  it("sem dia ativo, explica por que não dá para adicionar", () => {
    showDays([cancelledSunday]);
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);

    expect(screen.getByText("Este evento não tem dia ativo para receber ônibus.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Como fica cada dia" })).not.toBeInTheDocument();
  });

  it("tira do envio o dia cancelado enquanto o modal estava aberto", async () => {
    const { rerender } = render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);
    await screen.findByRole("button", { name: "Adicionar 2 ônibus" });

    showDays([friday, { ...saturday, status: OCCUPANCY_DAY_STATUSES.CANCELLED }]);
    rerender(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);
    fireEvent.submit(getForm());

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledWith({ eventDayIds: ["fri"], quantity: 1 }));
  });

  it("recarrega ao abrir, e a falha fica no modal em vez de derrubar a tela", () => {
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);

    expect(mocks.useQuery).toHaveBeenCalledWith(
      expect.objectContaining({ refetchOnMount: "always", throwOnError: false }),
    );
  });

  it.each([
    ["durante a recarga", { isFetching: true }],
    ["antes da primeira resposta depois de abrir", { isFetchedAfterMount: false }],
    ["quando a recarga falha", { isError: true }],
    ["sem rede", { isPaused: true }],
  ])("não envia com números antigos: %s", (_case, state) => {
    mocks.query = { ...mocks.query, ...state };
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);

    expect(screen.getByRole("button", { name: /^(Adicionar 1 ônibus|Atualizando…)$/ })).toBeDisabled();
    fireEvent.submit(getForm());
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it("não envia duas vezes na mesma tarefa, antes de a tela renderizar", async () => {
    mocks.mutateAsync.mockReturnValue(new Promise(() => {}));
    render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} initialDayId="fri" />);
    const form = getForm();

    await act(async () => {
      form.requestSubmit();
      form.requestSubmit();
    });

    expect(mocks.mutateAsync).toHaveBeenCalledTimes(1);
  });

  it("devolve o foco para onde quem abriu pediu", async () => {
    const target = document.createElement("button");
    document.body.append(target);
    const { unmount } = render(
      <AddBusesDialog eventId="event-1" onClose={vi.fn()} returnFocusRef={{ current: target }} />,
    );

    unmount();

    await waitFor(() => expect(target).toHaveFocus());
    target.remove();
  });

  it("envia os dados aparados e fecha", async () => {
    const onClose = vi.fn();
    render(<AddBusesDialog eventId="event-1" onClose={onClose} initialDayId="fri" />);

    fireEvent.change(screen.getByLabelText(/Empresa ou placa/), { target: { value: " ABC-1D23 " } });
    fireEvent.submit(getForm());

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(mocks.mutateAsync).toHaveBeenCalledWith({ eventDayIds: ["fri"], quantity: 1, label: "ABC-1D23" });
  });

  it("mostra o erro da API sem fechar nem perder o preenchimento", async () => {
    const onClose = vi.fn();
    mocks.mutateAsync.mockResolvedValue({ success: false, error: "Evento finalizado" });
    render(<AddBusesDialog eventId="event-1" onClose={onClose} initialDayId="fri" />);

    fireEvent.change(screen.getByLabelText(/Empresa ou placa/), { target: { value: "ABC-1D23" } });
    fireEvent.submit(getForm());

    expect(await screen.findByRole("alert")).toHaveTextContent("Evento finalizado");
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Empresa ou placa/)).toHaveValue("ABC-1D23");
    expect(screen.getByRole("checkbox", { name: /Sexta/ })).toBeChecked();
  });

  it("não envia duas vezes no clique duplo, nem fecha durante o envio", async () => {
    const onClose = vi.fn();
    let resolve: (value: unknown) => void = () => {};
    mocks.mutateAsync.mockReturnValue(new Promise((done) => (resolve = done)));
    render(<AddBusesDialog eventId="event-1" onClose={onClose} initialDayId="fri" />);

    fireEvent.submit(getForm());
    fireEvent.submit(getForm());
    await screen.findByRole("button", { name: /Adicionando/ });
    fireEvent.submit(getForm());
    fireEvent.keyDown(document, { key: "Escape" });

    expect(mocks.mutateAsync).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => resolve({ success: true, data: 1 }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("avisa que está carregando e oferece nova tentativa quando a ocupação falha", () => {
    mocks.query = { data: undefined, isError: false, isFetching: true, refetch: mocks.refetch };
    const { rerender } = render(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);
    expect(screen.getByRole("status", { name: "Carregando os dias do evento" })).toBeInTheDocument();

    mocks.query = { data: undefined, isError: true, isFetching: false, refetch: mocks.refetch };
    rerender(<AddBusesDialog eventId="event-1" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(mocks.refetch).toHaveBeenCalledOnce();
  });
});
