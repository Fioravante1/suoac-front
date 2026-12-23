import { createContext, useContext, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OCCUPANCY_DAY_STATUSES, type BusBoarding, type EventDayOccupancy } from "@/entities/bus";
import { EVENT_STATUSES, type Event } from "@/entities/event";
import { createQueryClient, queryKeys } from "@/shared/api";

import {
  EVENT,
  LUCIA,
  SUNDAY,
  buildBoarding,
  buildDay,
  buildFullBus,
  buildPassenger,
  toBusOccupancy,
} from "../../boarding-testing";

import { BusBoardingModal } from "./bus-boarding-modal";

const mocks = vi.hoisted(() => ({
  httpClient: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

/** A recusa da API como o `http-client` a lança: mensagem e corpo com o `code`. */
class ApiError extends Error {
  constructor(
    message: string,
    readonly body: { code: string },
  ) {
    super(message);
  }
}

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
  get HttpError() {
    return ApiError;
  },
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => mocks.toast }));
vi.mock("@/features/register-payment", () => ({
  PassengerPaymentsModal: function PaymentsStub({ eventPassenger, onClose }: PaymentsStubProps) {
    return (
      <button data-legacy-theme={useContext(LegacyTheme)} onClick={onClose}>
        Pagamentos de {eventPassenger.id}
      </button>
    );
  },
}));
vi.mock("@/shared/theme", () => ({
  LegacyThemeScope: ({ children }: { children: ReactNode }) => (
    <LegacyTheme.Provider value={true}>{children}</LegacyTheme.Provider>
  ),
}));

/** Diz ao modal simulado se ele está dentro do escopo do tema claro. */
const LegacyTheme = createContext(false);

interface PaymentsStubProps {
  eventPassenger: { id: string };
  onClose: () => void;
}

/** Segura uma resposta da API até o teste liberar. */
function createGate() {
  let open = () => {};
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });

  return { promise, open };
}

let queryClient: ReturnType<typeof createQueryClient>;

/** Os ônibus que a API simulada devolve; cada teste muda o que precisar. */
let boardings: BusBoarding[];
let dayOverrides: Partial<EventDayOccupancy>;
let moveSeat: (body: { busId: string; seatNumber: number }) => unknown;

function toBusPassengersDto({ bus, day: { id, ...day }, passengers }: BusBoarding) {
  return {
    bus,
    day: { eventDayId: id, label: "Dia 1", ...day },
    passengers: passengers.map(({ congregationName, ...passenger }) => ({
      ...passenger,
      congregation: { id: "c-1", name: congregationName },
    })),
  };
}

function respond(url: string, options?: { body: { busId: string; seatNumber: number } }) {
  if (url.endsWith("/seat") && options) return moveSeat(options.body);
  if (url.endsWith("/occupancy")) {
    const days = [buildDay(boardings.map(toBusOccupancy), dayOverrides), SUNDAY];

    return { days: days.map(({ id, ...day }) => ({ eventDayId: id, label: "", ...day })) };
  }
  if (url.startsWith("/event-passengers/")) return { id: LUCIA.eventPassengerId };

  const boarding = boardings.find(({ bus }) => url === `/buses/${bus.id}/passengers`);
  if (!boarding) throw new Error("Ônibus não encontrado");

  return toBusPassengersDto(boarding);
}

function moveLuciaTo(busId: string, seatNumber: number) {
  boardings = boardings.map((boarding) => ({
    ...boarding,
    passengers: [
      ...boarding.passengers.filter(({ eventPassengerId }) => eventPassengerId !== LUCIA.eventPassengerId),
      ...(boarding.bus.id === busId ? [{ ...LUCIA, seatNumber }] : []),
    ],
  }));
}

function renderModal(event: Event = EVENT) {
  const onClose = vi.fn();
  queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });

  render(
    <QueryClientProvider client={queryClient}>
      <BusBoardingModal event={event} initialBusId="bus-3" userRole="CIRCUIT_COORDINATOR" onClose={onClose} />
    </QueryClientProvider>,
  );

  return { onClose };
}

const getCard = () => screen.getByRole("region", { name: /Passageiro da poltrona/ });

async function openLucia() {
  fireEvent.click(await screen.findByRole("button", { name: "Poltrona 14, Lúcia Ferreira, Parcial" }));
}

async function chooseSeat(number: number) {
  await openLucia();
  fireEvent.click(screen.getByRole("button", { name: "Trocar poltrona" }));
  fireEvent.click(await screen.findByRole("button", { name: `Poltrona ${number}, livre` }));
}

describe("BusBoardingModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    boardings = [
      buildBoarding(3, [LUCIA, buildPassenger(2, { name: "Ana Souza" })]),
      buildBoarding(7, [buildPassenger(1, { eventPassengerId: "ep-7", name: "Caio Lima" })]),
    ];
    dayOverrides = {};
    moveSeat = ({ busId, seatNumber }) => {
      moveLuciaTo(busId, seatNumber);

      return {
        eventPassengerId: LUCIA.eventPassengerId,
        eventDayId: "friday",
        busId,
        busNumber: Number(busId.slice(4)),
        seatNumber,
      };
    };
    mocks.httpClient.mockImplementation(async (url, options) => respond(url, options));
  });

  it("mostra o ônibus, os números e a ficha de quem está na poltrona", async () => {
    renderModal();
    await openLucia();

    expect(screen.getByRole("dialog", { name: "Ônibus 3, Sexta-feira, 23/10" })).toBeInTheDocument();
    expect(getCard()).toHaveTextContent("Lúcia Ferreira");
    expect(getCard()).toHaveTextContent("Jardim Paulista");
    expect(getCard()).toHaveTextContent("Sex · Dom");
    expect(getCard()).toHaveTextContent("RG 93.127.498-6");
    expect(screen.getByRole("button", { name: /^14\s*Lúcia Ferreira/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("escolher pelo nome marca a poltrona, e fechar a ficha desmarca", async () => {
    renderModal();
    fireEvent.click(await screen.findByRole("button", { name: /^2\s*Ana Souza/ }));

    const seat = screen.getByRole("button", { name: "Poltrona 2, Ana Souza, Pago" });
    expect(seat).toHaveAttribute("aria-pressed", "true");
    expect(within(getCard()).queryByRole("button", { name: "Registrar pagamento" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Fechar ficha" }));
    expect(seat).toHaveAttribute("aria-pressed", "false");
  });

  it("anda para o ônibus vizinho do dia e para no limite", async () => {
    renderModal();
    await screen.findByRole("button", { name: /Lúcia Ferreira, Parcial/ });
    expect(screen.getByRole("button", { name: "Ônibus anterior" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Próximo ônibus, ônibus 7" }));

    expect(await screen.findByRole("button", { name: "Poltrona 1, Caio Lima, Pago" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próximo ônibus" })).toBeDisabled();
  });

  it("filtra a lista e avisa quando ninguém corresponde", async () => {
    renderModal();
    fireEvent.click(await screen.findByRole("button", { name: /Pagamento em aberto/ }));
    expect(screen.queryByRole("button", { name: /^2\s*Ana Souza/ })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Buscar neste ônibus"), { target: { value: "xyz" } });
    expect(screen.getByText("Nenhum passageiro encontrado neste ônibus")).toBeInTheDocument();
  });

  it("troca para outro ônibus e abre a ficha no lugar novo", async () => {
    renderModal();
    await openLucia();
    fireEvent.click(screen.getByRole("button", { name: "Trocar poltrona" }));
    fireEvent.click(screen.getByRole("button", { name: /^Ônibus 7/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Poltrona 19, livre" }));
    expect(screen.getByText("Do ônibus 3 para o ônibus 7 · só na sexta-feira, 23/10")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));

    await waitFor(() =>
      expect(mocks.toast.success).toHaveBeenCalledWith("Lúcia Ferreira está na poltrona 19 do ônibus 7"),
    );
    expect(mocks.httpClient).toHaveBeenCalledWith("/event-passengers/ep-14/days/friday/seat", {
      method: "PATCH",
      body: { busId: "bus-7", seatNumber: 19 },
    });
    expect(screen.getByRole("region", { name: "Passageiro da poltrona 19" })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: /^Ônibus 7/ })).toBeInTheDocument();
  });

  it("com a poltrona ocupada por outra pessoa, avisa, atualiza a planta e deixa escolher outra", async () => {
    moveSeat = () => {
      boardings[0].passengers.push(buildPassenger(19, { name: "Marcos Lima" }));
      throw new ApiError("Esta poltrona já está ocupada", { code: "SEAT_TAKEN" });
    };
    renderModal();
    await chooseSeat(19);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("A poltrona 19 acabou de ser ocupada");
    expect(alert).toHaveTextContent("Lúcia Ferreira continua na poltrona 14");
    expect(screen.getByRole("button", { name: "Poltrona 19, ocupada" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Poltrona 22, livre" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar troca" })).toBeInTheDocument();
  });

  it("em outra recusa mostra o motivo e mantém a confirmação", async () => {
    moveSeat = () => {
      throw new ApiError("Este evento foi finalizado", { code: "EVENT_STATUS_INVALID" });
    };
    renderModal();
    await chooseSeat(19);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));

    await waitFor(() => expect(mocks.toast.error).toHaveBeenCalledWith("Este evento foi finalizado"));
    expect(screen.getByRole("button", { name: "Confirmar troca" })).toBeInTheDocument();
  });

  it("o Esc desiste da troca antes de fechar a tela", async () => {
    const { onClose } = renderModal();
    await chooseSeat(19);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(getCard()).toHaveTextContent("Lúcia Ferreira");
    expect(getCard().closest("[tabindex='-1']")).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("com o ônibus lotado, a troca começa no primeiro com lugar", async () => {
    const full = buildFullBus(3);
    full.passengers[13] = LUCIA;
    boardings = [full, boardings[1]];
    renderModal();
    await openLucia();
    fireEvent.click(screen.getByRole("button", { name: "Trocar poltrona" }));

    expect(screen.getByRole("button", { name: /^Ônibus 7/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /^Ônibus 3/ })).not.toBeInTheDocument();
  });

  it("com o dia lotado, desativa a troca e explica", async () => {
    const full = buildFullBus(3);
    full.passengers[13] = LUCIA;
    boardings = [full];
    renderModal();
    await openLucia();

    const swapButton = screen.getByRole("button", { name: "Trocar poltrona" });
    expect(swapButton).toBeDisabled();
    expect(swapButton).toHaveAccessibleDescription(/Todos os ônibus deste dia estão lotados/);
  });

  it.each([
    ["evento finalizado", { ...EVENT, status: EVENT_STATUSES.FINISHED }, {}],
    ["dia cancelado", EVENT, { status: OCCUPANCY_DAY_STATUSES.CANCELLED }],
  ])("não oferece a troca com %s", async (_, event, overrides) => {
    dayOverrides = overrides;
    renderModal(event);
    await openLucia();

    expect(screen.queryByRole("button", { name: "Trocar poltrona" })).not.toBeInTheDocument();
  });

  it("com as inscrições encerradas, ainda troca a poltrona, mas não registra pagamento", async () => {
    renderModal({ ...EVENT, status: EVENT_STATUSES.CLOSED });
    await openLucia();

    expect(screen.getByRole("button", { name: "Trocar poltrona" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Registrar pagamento" })).not.toBeInTheDocument();
  });

  it("abre os pagamentos com a inscrição completa e devolve o foco ao fechar", async () => {
    renderModal();
    await openLucia();
    const payButton = screen.getByRole("button", { name: "Registrar pagamento" });
    payButton.focus();
    fireEvent.click(payButton);

    fireEvent.click(await screen.findByRole("button", { name: "Pagamentos de ep-14" }));
    await waitFor(() => expect(payButton).toHaveFocus());
  });

  it("avisa quando os pagamentos não abrem", async () => {
    renderModal();
    await openLucia();
    mocks.httpClient.mockRejectedValueOnce(new Error("Falha de rede"));
    fireEvent.click(screen.getByRole("button", { name: "Registrar pagamento" }));

    await waitFor(() => expect(mocks.toast.error).toHaveBeenCalled());
  });

  it("quitada a inscrição, o botão some e o foco volta para a ficha", async () => {
    renderModal();
    await openLucia();
    const payButton = screen.getByRole("button", { name: "Registrar pagamento" });
    payButton.focus();
    fireEvent.click(payButton);
    const payments = await screen.findByRole("button", { name: "Pagamentos de ep-14" });
    expect(payments).toHaveAttribute("data-legacy-theme", "true");

    boardings[0].passengers[0] = { ...LUCIA, paymentStatus: "PAID" };
    await act(() => queryClient.invalidateQueries({ queryKey: queryKeys.buses.all }));
    await waitFor(() => expect(payButton).not.toBeInTheDocument());
    fireEvent.click(payments);

    await waitFor(() => expect(getCard().closest("[tabindex='-1']")).toHaveFocus());
  });

  it("não abre os pagamentos por cima de uma troca começada durante a busca", async () => {
    const detail = createGate();
    mocks.httpClient.mockImplementation(async (url, options) => {
      if (url.startsWith("/event-passengers/")) await detail.promise;

      return respond(url, options);
    });
    renderModal();
    await openLucia();
    fireEvent.click(screen.getByRole("button", { name: "Registrar pagamento" }));
    fireEvent.click(screen.getByRole("button", { name: "Trocar poltrona" }));

    await act(async () => detail.open());

    expect(screen.getByRole("heading", { name: /Lúcia Ferreira/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pagamentos de/ })).not.toBeInTheDocument();
  });

  it("com a troca enviada, o Esc espera a resposta", async () => {
    const saving = createGate();
    const save = moveSeat;
    moveSeat = async (body) => {
      await saving.promise;

      return save(body);
    };
    const { onClose } = renderModal();
    await chooseSeat(19);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Confirmar troca" })).toHaveAttribute("aria-busy"));

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Confirmar troca" })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => saving.open());
    await waitFor(() => expect(mocks.toast.success).toHaveBeenCalled());
  });

  it("depois da troca, fechar a ficha leva o foco à poltrona nova", async () => {
    renderModal();
    // No navegador o clique dá o foco; aqui, não.
    (await screen.findByRole("button", { name: "Poltrona 14, Lúcia Ferreira, Parcial" })).focus();
    await chooseSeat(19);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));
    await waitFor(() => expect(mocks.toast.success).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "Fechar ficha" }));

    expect(screen.getByRole("button", { name: "Poltrona 19, Lúcia Ferreira, Parcial" })).toHaveFocus();
  });

  it("os totais acompanham a lista mesmo com a ocupação do evento atrasada", async () => {
    const stale = [buildDay(boardings.map(toBusOccupancy)), SUNDAY];
    boardings[0].passengers.push(buildPassenger(6));
    mocks.httpClient.mockImplementation(async (url, options) =>
      url.endsWith("/occupancy")
        ? { days: stale.map(({ id, ...day }) => ({ eventDayId: id, label: "", ...day })) }
        : respond(url, options),
    );
    renderModal();
    await screen.findByRole("button", { name: /Lúcia Ferreira, Parcial/ });

    expect(screen.getAllByRole("definition").map((item) => item.textContent)).toEqual(["3/46", "43", "1"]);
  });

  it("atualiza a ocupação do dia ao mudar de ônibus e ao começar uma troca", async () => {
    const countOccupancyCalls = () => mocks.httpClient.mock.calls.filter(([url]) => url.endsWith("/occupancy")).length;
    renderModal();
    await screen.findByRole("button", { name: /Lúcia Ferreira, Parcial/ });
    expect(countOccupancyCalls()).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Próximo ônibus, ônibus 7" }));
    await waitFor(() => expect(countOccupancyCalls()).toBe(2));

    fireEvent.click(await screen.findByRole("button", { name: "Poltrona 1, Caio Lima, Pago" }));
    fireEvent.click(screen.getByRole("button", { name: "Trocar poltrona" }));
    await waitFor(() => expect(countOccupancyCalls()).toBe(3));
  });

  it("na falha oferece tentar de novo, e recupera", async () => {
    mocks.httpClient.mockRejectedValue(new Error("Falha de rede"));
    renderModal();
    const retry = await screen.findByRole("button", { name: "Tentar novamente" });

    mocks.httpClient.mockImplementation(async (url, options) => respond(url, options));
    fireEvent.click(retry);

    expect(await screen.findByRole("button", { name: /Lúcia Ferreira, Parcial/ })).toBeInTheDocument();
  });
});
