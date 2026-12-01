import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { USER_ROLES } from "@/shared/auth";

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  useAuth: () => ({
    user: {
      id: "u1",
      name: "Marcos",
      email: "marcos@gmail.com",
      role: USER_ROLES.CIRCUIT_COORDINATOR,
      isActive: true,
      circuitId: "c1",
      congregationId: null,
    },
  }),
}));
vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  useQuery: () => ({ data: undefined, isLoading: false }),
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: vi.fn() }) }));
vi.mock("../../api/password-change-context", () => ({ passwordChangeContextOptions: () => ({ queryKey: ["x"] }) }));
vi.mock("../../api/voluntary-change-password-action", () => ({ voluntaryChangePasswordAction: vi.fn() }));
vi.mock("../../api/request-account-password-reset-action", () => ({ requestAccountPasswordResetAction: vi.fn() }));

import { ChangePasswordDialog } from "./change-password-dialog";

describe("ChangePasswordDialog", () => {
  it("abre direto na etapa do formulário, já aberto, com o e-mail da conta no subtítulo", () => {
    render(<ChangePasswordDialog onClose={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: "Alterar senha" })).toBeInTheDocument();
    expect(screen.getByText("marcos@gmail.com")).toBeInTheDocument();
  });
});
