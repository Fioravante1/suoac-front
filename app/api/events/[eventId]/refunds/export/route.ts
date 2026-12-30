import type { NextRequest } from "next/server";

import { exportRefundsResponse } from "@/features/event/manage-refunds/api/export-refunds-response";

/**
 * Em segundos. Cobre os 60 da exportacao (`EXPORT_TIMEOUT_MS`) e a renovacao da sessao, com folga: sem
 * isto, a plataforma poderia cortar a funcao antes de a mensagem de prazo esgotado sair.
 */
export const maxDuration = 90;

export async function GET(request: NextRequest, ctx: { params: Promise<{ eventId: string }> }): Promise<Response> {
  const { eventId } = await ctx.params;
  const format = request.nextUrl.searchParams.get("format") ?? undefined;

  return exportRefundsResponse({ eventId, format });
}
