import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { routes } from "@/shared/config";

import { CONGREGATION_PASSENGERS, EVENT, renderWithQuery } from "../../overview-testing";

import { CongregationPassengersCard } from "./congregation-passengers-card";

const mocks = vi.hoisted(() => ({ passengers: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({ "/passengers": mocks.passengers }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("lista nome, dias, valor e status, e leva a todos os inscritos", async () => {
  mocks.passengers.mockResolvedValue(CONGREGATION_PASSENGERS);
  renderWithQuery(<CongregationPassengersCard event={EVENT} congregationId="g1" />);

  const row = await screen.findByRole("listitem");
  expect(row).toHaveTextContent("Bruno Carvalho");
  expect(row).toHaveTextContent("Sex · Sáb");
  expect(row).toHaveTextContent(/R\$\s40 em aberto/);
  expect(row).toHaveTextContent("Parcial");
  expect(screen.getByRole("link", { name: "Ver os 64" })).toHaveAttribute("href", routes.eventEnrollments(EVENT.id));
});

it("não mostra o dia cancelado entre os dias da viagem", async () => {
  const [friday, ...others] = EVENT.days ?? [];
  const event = { ...EVENT, days: [{ ...friday, status: "CANCELLED" as const }, ...others] };
  mocks.passengers.mockResolvedValue(CONGREGATION_PASSENGERS);
  renderWithQuery(<CongregationPassengersCard event={event} congregationId="g1" />);

  expect(await screen.findByText("Sáb")).toBeInTheDocument();
});

it("escreve os dias na ordem do evento, qualquer que seja a da API", async () => {
  const [bruno] = CONGREGATION_PASSENGERS.passengers;
  mocks.passengers.mockResolvedValue({ total: 1, passengers: [{ ...bruno, days: bruno.days.toReversed() }] });
  renderWithQuery(<CongregationPassengersCard event={EVENT} congregationId="g1" />);

  expect(await screen.findByText("Sex · Sáb")).toBeInTheDocument();
});

it("orienta quando ninguém foi inscrito", async () => {
  mocks.passengers.mockResolvedValue({ total: 0, passengers: [] });
  renderWithQuery(<CongregationPassengersCard event={EVENT} congregationId="g1" />);

  expect(await screen.findByText("Ninguém inscrito ainda")).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("recupera a falha no próprio bloco, que recebe o foco", async () => {
  mocks.passengers.mockRejectedValueOnce(new Error("Falha de rede")).mockResolvedValue(CONGREGATION_PASSENGERS);
  renderWithQuery(<CongregationPassengersCard event={EVENT} congregationId="g1" />);

  fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));

  expect(screen.getByRole("region", { name: "Passageiros da congregação" })).toHaveFocus();
  expect(await screen.findByText("Bruno Carvalho")).toBeInTheDocument();
});
