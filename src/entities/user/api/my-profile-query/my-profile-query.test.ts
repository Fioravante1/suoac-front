import { beforeEach, describe, expect, it, vi } from "vitest";

const { httpClientMock } = vi.hoisted(() => ({ httpClientMock: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { users: { me: "/users/me" } },
  httpClient: httpClientMock,
}));

import { queryKeys } from "@/shared/api";
import { USER_ROLES } from "@/shared/auth";
import type { UserProfile } from "../../model/user";

import { fetchMyProfile } from "./my-profile-query";
import { myProfileOptions } from "./my-profile-options";

const profile: UserProfile = {
  id: "user-1",
  name: "Marcos Oliveira",
  email: "marcos.oliveira@exemplo.com",
  phone: "19998765432",
  role: USER_ROLES.CIRCUIT_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

describe("myProfileQuery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("busca o perfil autenticado em GET /users/me", async () => {
    httpClientMock.mockResolvedValueOnce(profile);

    const result = await fetchMyProfile();

    expect(httpClientMock).toHaveBeenCalledWith("/users/me");
    expect(result).toEqual(profile);
  });

  it("monta as opcoes do TanStack Query com chave por usuario e erro local ao modal", () => {
    const enabled = myProfileOptions("user-1");
    expect(enabled.queryKey).toEqual(queryKeys.users.me("user-1"));
    expect(enabled.enabled).toBe(true);
    expect(enabled.throwOnError).toBe(false);

    const disabled = myProfileOptions("");
    expect(disabled.enabled).toBe(false);
  });
});
