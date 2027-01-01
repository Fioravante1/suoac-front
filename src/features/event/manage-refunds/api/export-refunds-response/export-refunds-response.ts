import "server-only";

import { endpoints } from "@/shared/api/http-client";
import { fileErrorResponse, proxyFileResponse } from "@/shared/api/proxy-file-response";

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

export async function exportRefundsResponse(params: { eventId: string; format?: string }): Promise<Response> {
  const format = parseFormat(params.format);
  if (format === null) {
    return fileErrorResponse(400, "Formato de exportação inválido.");
  }

  return proxyFileResponse({
    buildPath: () => endpoints.refunds.export(params.eventId, format),
    fallbackContentType: CONTENT_TYPES[format],
    fallbackFilename: `devolucoes-${params.eventId}.${format}`,
    failureMessage: GENERIC_ERROR,
  });
}
