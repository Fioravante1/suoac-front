import type { NextRequest } from "next/server";

import { exportRefundsResponse } from "@/features/event/manage-refunds/api/export-refunds-response";

export async function GET(request: NextRequest, ctx: { params: Promise<{ eventId: string }> }): Promise<Response> {
  const { eventId } = await ctx.params;
  const format = request.nextUrl.searchParams.get("format") ?? undefined;

  return exportRefundsResponse({ eventId, format });
}
