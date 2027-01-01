import { screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { TEAM_MEMBERS, renderWithQuery } from "../../overview-testing";

import { AssistantNotice } from "./assistant-notice";

const mocks = vi.hoisted(() => ({ members: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({ "/team/members": mocks.members }),
}));

it("diz com quem fica a finalização da lista", async () => {
  mocks.members.mockResolvedValue(TEAM_MEMBERS);
  renderWithQuery(<AssistantNotice congregationId="g1" />);

  expect(
    await screen.findByText(/Finalizar a lista fica com Ana Souza, coordenador do arranjo de ônibus na congregação\./),
  ).toBeInTheDocument();
});

it("não escolhe um nome quando mais de uma pessoa coordena", async () => {
  mocks.members.mockResolvedValue([...TEAM_MEMBERS, { ...TEAM_MEMBERS[0], id: "marta", name: "Marta Dias" }]);
  renderWithQuery(<AssistantNotice congregationId="g1" />);

  await waitFor(() => expect(mocks.members).toHaveBeenCalled());
  expect(screen.getByText(/fica com o coordenador do arranjo/)).toBeInTheDocument();
  expect(screen.queryByText(/Ana Souza/)).not.toBeInTheDocument();
});

it("continua inteiro sem o nome", async () => {
  mocks.members.mockRejectedValue(new Error("Falha de rede"));
  renderWithQuery(<AssistantNotice congregationId="g1" />);

  expect(
    await screen.findByText(/Finalizar a lista fica com o coordenador do arranjo de ônibus na congregação\./),
  ).toBeInTheDocument();
});
