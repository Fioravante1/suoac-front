import "server-only";

import { endpoints, httpClientRaw, HttpError } from "@/shared/api/http-client";
import { EXPORT_TIMEOUT_MS } from "@/shared/api/request-timeout";
import { getSession } from "@/shared/auth/session";

type RefundExportFormat = "xlsx" | "pdf";

const CONTENT_TYPES: Record<RefundExportFormat, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

const GENERIC_ERROR = "Não foi possível exportar a lista de devoluções.";

function parseFormat(raw?: string): RefundExportFormat | null {
  if (!raw || raw === "xlsx") return "xlsx";
  if (raw === "pdf") return "pdf";
  return null;
}

function jsonError(statusCode: number, message: string): Response {
  return Response.json({ statusCode, message }, { status: statusCode });
}

function normalizeMessage(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.length > 0) return value;
  if (Array.isArray(value) && value.length > 0) return value.map(String).join(", ");
  return fallback;
}

export async function exportRefundsResponse(params: { eventId: string; format?: string }): Promise<Response> {
  const format = parseFormat(params.format);
  if (format === null) {
    return jsonError(400, "Formato de exportação inválido.");
  }

  const session = await getSession();
  if (!session) {
    return jsonError(401, "Sessão expirada. Faça login novamente.");
  }

  const path = endpoints.refunds.export(params.eventId, format);

  try {
    const upstream = await httpClientRaw(path, { timeoutMs: EXPORT_TIMEOUT_MS });

    if (!upstream.ok) {
      const text = await upstream.text();
      let message = GENERIC_ERROR;

      try {
        const parsed = JSON.parse(text) as { message?: unknown };
        message = normalizeMessage(parsed.message, GENERIC_ERROR);
      } catch {
        message = normalizeMessage(text, GENERIC_ERROR);
      }

      return jsonError(upstream.status, message);
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? CONTENT_TYPES[format],
        "Content-Disposition":
          upstream.headers.get("Content-Disposition") ??
          `attachment; filename="devolucoes-${params.eventId}.${format}"`,
      },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonError(error.status, error.message);
    }

    return jsonError(500, GENERIC_ERROR);
  }
}
