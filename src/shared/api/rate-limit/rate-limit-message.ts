const UNKNOWN_WAIT_MESSAGE = "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
const SECONDS_PER_MINUTE = 60;

/**
 * Texto para um `429` da API, com a espera que ela informa em `retryAfterSeconds`. Sem esse campo, como no limite por
 * endereco, fica o texto sem prazo.
 */
export function rateLimitMessage(body: unknown): string {
  const seconds = readRetryAfterSeconds(body);

  if (seconds === null) {
    return UNKNOWN_WAIT_MESSAGE;
  }

  return `Muitas tentativas. Aguarde ${formatWait(seconds)} e tente de novo.`;
}

function readRetryAfterSeconds(body: unknown): number | null {
  if (typeof body !== "object" || body === null || !("retryAfterSeconds" in body)) {
    return null;
  }

  const { retryAfterSeconds } = body;

  if (typeof retryAfterSeconds !== "number" || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) {
    return null;
  }

  return Math.ceil(retryAfterSeconds);
}

/** A partir de um minuto, arredonda para cima: quem voltar no prazo dito nao pode ser recusado de novo. */
function formatWait(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) {
    return seconds === 1 ? "1 segundo" : `${seconds} segundos`;
  }

  const minutes = Math.ceil(seconds / SECONDS_PER_MINUTE);

  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
}
