import { beforeEach, describe, expect, it, vi } from "vitest";

import { isOverviewRedesignEnabled } from "./overview-redesign";

const mocks = vi.hoisted(() => ({ shell: vi.fn(), overview: vi.fn() }));
vi.mock("./feature-flags", () => ({ redesignAppShellFlag: mocks.shell, redesignOverviewFlag: mocks.overview }));

describe("isOverviewRedesignEnabled", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    { shell: false, overview: false, expected: false },
    { shell: true, overview: false, expected: false },
    { shell: false, overview: true, expected: false },
    { shell: true, overview: true, expected: true },
  ])("com shell $shell e visão geral $overview, responde $expected", async ({ shell, overview, expected }) => {
    mocks.shell.mockResolvedValue(shell);
    mocks.overview.mockResolvedValue(overview);

    await expect(isOverviewRedesignEnabled()).resolves.toBe(expected);
  });
});
