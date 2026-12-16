import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ exportRefundsResponse: vi.fn() }));

vi.mock("@/features/event/manage-refunds/api/export-refunds-response", () => ({
  exportRefundsResponse: mocks.exportRefundsResponse,
}));

import { GET } from "./route";

describe("GET /api/events/[eventId]/refunds/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delega eventId e format para exportRefundsResponse", async () => {
    const response = new Response("ok", { status: 200 });
    mocks.exportRefundsResponse.mockResolvedValue(response);

    const req = { nextUrl: new URL("http://localhost/api/events/e1/refunds/export?format=pdf") } as NextRequest;
    const result = await GET(req, { params: Promise.resolve({ eventId: "e1" }) });

    expect(mocks.exportRefundsResponse).toHaveBeenCalledWith({ eventId: "e1", format: "pdf" });
    expect(result).toBe(response);
  });
});
