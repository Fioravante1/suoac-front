import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { EVENT_STATUSES } from "@/entities/event";

import {
  CONGREGATION_DASHBOARD,
  CONGREGATION_PASSENGERS,
  EVENT,
  TEAM_MEMBERS,
  renderWithQuery,
} from "../../overview-testing";

import { CongregationOverview } from "./congregation-overview";

const mocks = vi.hoisted(() => ({ dashboard: vi.fn(), passengers: vi.fn(), members: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({
    "/dashboard": mocks.dashboard,
    "/passengers": mocks.passengers,
    "/team/members": mocks.members,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.dashboard.mockResolvedValue(CONGREGATION_DASHBOARD);
  mocks.passengers.mockResolvedValue(CONGREGATION_PASSENGERS);
  mocks.members.mockResolvedValue(TEAM_MEMBERS);
});

it("consulta a mesma congregação em todos os blocos e deixa o coordenador gerenciar a equipe", async () => {
  renderWithQuery(<CongregationOverview event={EVENT} congregationId="g2" isAssistant={false} />);

  expect(await screen.findByText("Bruno Carvalho")).toBeInTheDocument();
  expect(mocks.dashboard).toHaveBeenCalledWith(`/api/events/${EVENT.id}/congregations/g2/dashboard`);
  expect(mocks.passengers).toHaveBeenCalledWith(`/api/events/${EVENT.id}/congregations/g2/passengers`);
  expect(mocks.members).toHaveBeenCalledWith("/api/congregations/g2/team/members");
  expect(screen.getByRole("link", { name: "Gerenciar a equipe" })).toBeInTheDocument();
  expect(screen.queryByText(/Você é assistente/)).not.toBeInTheDocument();
});

it("avisa o assistente do que não cabe a ele, sem a gestão da equipe", async () => {
  renderWithQuery(<CongregationOverview event={EVENT} congregationId="g1" isAssistant />);

  expect(await screen.findByText(/Você é assistente/)).toBeInTheDocument();
  expect(await screen.findByText("Paulo Lima")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Gerenciar a equipe" })).not.toBeInTheDocument();
});

it("a falha de um bloco não derruba os outros", async () => {
  mocks.members.mockRejectedValue(new Error("Falha de rede"));
  renderWithQuery(<CongregationOverview event={EVENT} congregationId="g1" isAssistant={false} />);

  expect(await screen.findByText("Não foi possível carregar a equipe")).toBeInTheDocument();
  expect(await screen.findByText("Bruno Carvalho")).toBeInTheDocument();
  expect(await screen.findByText("78%")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Prazos" })).toBeInTheDocument();
});

it("no evento cancelado, avisa e esconde os prazos e os lugares livres", async () => {
  const event = { ...EVENT, status: EVENT_STATUSES.CANCELLED };
  renderWithQuery(<CongregationOverview event={event} congregationId="g1" isAssistant />);

  expect(screen.getByRole("region", { name: "Evento cancelado" })).toBeInTheDocument();
  expect(await screen.findByText("Bruno Carvalho")).toBeInTheDocument();
  expect(await screen.findByText("78%")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Prazos" })).not.toBeInTheDocument();
  expect(screen.queryByText(/Lugares livres/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Você é assistente/)).not.toBeInTheDocument();
});

it("explica que a congregação não participa, sem consultas que a API recusaria", () => {
  const event = { ...EVENT, allCongregations: false, congregationIds: ["g2"] };
  renderWithQuery(<CongregationOverview event={event} congregationId="g1" isAssistant={false} />);

  expect(screen.getByRole("region", { name: "Esta congregação não participa deste evento" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Tentar novamente/ })).not.toBeInTheDocument();
  expect(mocks.dashboard).not.toHaveBeenCalled();
  expect(mocks.passengers).not.toHaveBeenCalled();
  expect(mocks.members).not.toHaveBeenCalled();
});
