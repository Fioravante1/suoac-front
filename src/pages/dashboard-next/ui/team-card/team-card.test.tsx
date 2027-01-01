import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { routes } from "@/shared/config";

import { TEAM_MEMBERS, renderWithQuery } from "../../overview-testing";

import { TeamCard } from "./team-card";

const mocks = vi.hoisted(() => ({ members: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({ "/team/members": mocks.members }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("mostra a equipe com o papel por extenso e deixa o coordenador gerenciar", async () => {
  mocks.members.mockResolvedValue(TEAM_MEMBERS);
  renderWithQuery(<TeamCard congregationId="g1" canManage />);

  const [coordinator, assistant] = await screen.findAllByRole("listitem");
  expect(coordinator).toHaveTextContent("Ana SouzaCoordenador do arranjo de ônibus na congregação");
  expect(assistant).toHaveTextContent("Paulo LimaAssistente do arranjo de ônibus na congregação");
  expect(screen.getByRole("link", { name: "Gerenciar a equipe" })).toHaveAttribute("href", routes.team);
});

it("não oferece a gestão ao assistente", async () => {
  mocks.members.mockResolvedValue(TEAM_MEMBERS);
  renderWithQuery(<TeamCard congregationId="g1" canManage={false} />);

  expect(await screen.findByText("Ana Souza")).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("explica a equipe vazia", async () => {
  mocks.members.mockResolvedValue([]);
  renderWithQuery(<TeamCard congregationId="g1" canManage={false} />);

  expect(await screen.findByText("Ninguém cuida desta congregação ainda.")).toBeInTheDocument();
});

it("recupera a falha no próprio bloco", async () => {
  mocks.members.mockRejectedValueOnce(new Error("Falha de rede")).mockResolvedValue(TEAM_MEMBERS);
  renderWithQuery(<TeamCard congregationId="g1" canManage />);

  fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));

  expect(await screen.findByText("Ana Souza")).toBeInTheDocument();
});
