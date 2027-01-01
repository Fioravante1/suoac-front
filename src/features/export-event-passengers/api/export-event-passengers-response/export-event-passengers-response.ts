import "server-only";

import { endpoints } from "@/shared/api/http-client";
import { fileErrorResponse, proxyFileResponse } from "@/shared/api/proxy-file-response";

import { EXPORT_FORMAT_CONTENT_TYPES, parseExportFormat } from "../../model/export-format";

interface ExportParams {
  eventId: string;
  congregationId?: string;
  /** Variante da lista (`carrier`/`boarding`). Repassada como string; o backend valida (400 se inválida). */
  variant?: string;
  /** Formato cru vindo da query (`pdf`/`xlsx`). Validado aqui via `parseExportFormat`. */
  format?: string;
}

const GENERIC_ERROR = "Não foi possível exportar o arquivo.";

/**
 * Exportação de inscritos (PDF ou Excel) pelo `proxyFileResponse`. O formato inválido é recusado aqui,
 * sem tocar a API. Consumido apenas pelo Route Handler em `/app`.
 */
export async function exportEventPassengersResponse({
  eventId,
  congregationId,
  variant,
  format: rawFormat,
}: ExportParams): Promise<Response> {
  const format = parseExportFormat(rawFormat ?? null);

  if (format === null) {
    return fileErrorResponse(400, "Formato de exportação inválido.");
  }

  const params = new URLSearchParams();
  if (congregationId) params.set("congregationId", congregationId);
  if (variant) params.set("variant", variant);

  const query = params.toString();

  return proxyFileResponse({
    buildPath: ({ circuitId }) => {
      const basePath = endpoints.eventPassengers.export(circuitId, eventId, format);

      return query ? `${basePath}?${query}` : basePath;
    },
    fallbackContentType: EXPORT_FORMAT_CONTENT_TYPES[format],
    fallbackFilename: `inscritos-${eventId}.${format}`,
    failureMessage: GENERIC_ERROR,
  });
}
