import { TOKENS, USERS } from "./shell-fixtures.mjs";

/**
 * As sessoes que vencem e se renovam, para `session-renewal.spec.ts`. As outras specs usam os tokens
 * fixos das fixtures, que nunca vencem.
 *
 * Como a API real, cada renovacao troca o refresh token e recusa com `401` o que ja foi usado, sem
 * encerrar a sessao. Cada teste abre a sua com um id proprio, entao a suite roda em paralelo.
 */
const sessions = new Map();

const TOKEN_LIFETIME_SECONDS = 15 * 60;
/** Quanto a renovacao espera pela da outra aba antes de desistir e seguir sozinha. */
const PAIR_TIMEOUT_MS = 10_000;

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function buildAccessToken(id, version, expiresInSeconds) {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;

  return `${encode({ alg: "none" })}.${encode({ sid: id, version, exp })}.e2e`;
}

function readAccessToken(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function toTokens(id, session) {
  return {
    accessToken: buildAccessToken(id, session.version, TOKEN_LIFETIME_SECONDS),
    refreshToken: `${id}:${session.version}`,
  };
}

/**
 * Abre a sessao. `renewal` diz como a API responde a renovacao: na hora (`immediate`), so quando duas
 * chegarem juntas (`paired`), so quando a sessao for encerrada (`held`) ou sempre com `429` (`limited`). `silent` diz a que ela nunca responde: leituras (`reads`) ou alteracoes (`writes`).
 * `mustChangePassword` faz a API recusar tudo ate a troca da senha.
 */
export function openSession({ id, userKey, renewal = "immediate", silent = null, mustChangePassword = false }) {
  const session = {
    userKey,
    renewal,
    silent,
    mustChangePassword,
    version: 1,
    isOpen: true,
    renewed: 0,
    refused: 0,
    limited: 0,
    writes: 0,
    waiting: [],
  };

  sessions.set(id, session);

  return { ...toTokens(id, session), expiredAccessToken: buildAccessToken(id, session.version, -60) };
}

export function readSessionReport(id) {
  const { renewed, refused, limited, writes, waiting } = sessions.get(id);

  return { renewed, refused, limited, writes, waiting: waiting.length };
}

export function closeSession(id) {
  const session = sessions.get(id);

  session.isOpen = false;
  session.waiting.splice(0).forEach((release) => release());
}

/** Segura a renovacao ate a outra aba chegar, ou ate o teste encerrar a sessao. */
async function waitForTurn(session) {
  if (session.renewal === "immediate" || !session.isOpen) return;

  const released = new Promise((resolve) => session.waiting.push(resolve));

  if (session.renewal === "paired" && session.waiting.length === 2) {
    session.renewal = "immediate";
    session.waiting.splice(0).forEach((release) => release());
  }

  await Promise.race([released, new Promise((resolve) => setTimeout(resolve, PAIR_TIMEOUT_MS))]);
}

/** Diz se a renovacao esbarra no limite de tentativas, e conta quantas esbarraram. */
export function isRenewalLimited(refreshToken) {
  const session = sessions.get(String(refreshToken).split(":")[0]);

  if (session?.renewal !== "limited") return false;

  session.limited += 1;

  return true;
}

/** A resposta de `POST /auth/refresh`; `null` quando a API recusa. */
export async function renewTokens(refreshToken) {
  const fixed = Object.entries(TOKENS).find(([, token]) => refreshToken === `${token}-refresh`);

  if (fixed) return toRefreshResponse({ accessToken: fixed[1], refreshToken }, fixed[0]);

  const [id] = String(refreshToken).split(":");
  const session = sessions.get(id);

  if (!session) return null;

  await waitForTurn(session);

  if (!session.isOpen || refreshToken !== `${id}:${session.version}`) {
    session.refused += 1;
    return null;
  }

  session.version += 1;
  session.renewed += 1;

  return toRefreshResponse(toTokens(id, session), session.userKey);
}

function toRefreshResponse(tokens, userKey) {
  return { ...tokens, extendedSession: false, refreshExpiresIn: 604800, user: USERS[userKey] };
}

/**
 * Confere o token de uma chamada autenticada:
 *
 * - `token`: o fixo da conta, com que as rotas simuladas decidem o que devolver; `null` recusa com `401`;
 * - `isSilent`: a API recebe a chamada e nunca responde;
 * - `mustChangePassword`: a API recusa com `403` ate a pessoa trocar a senha.
 */
export function authorize(token, method) {
  const payload = token === null ? null : readAccessToken(token);

  if (!payload) return { token, isSilent: false };

  const session = sessions.get(payload.sid);

  if (!session?.isOpen || payload.exp * 1000 <= Date.now()) return { token: null, isSilent: false };

  const isWrite = method !== "GET";

  if (isWrite) session.writes += 1;

  return {
    token: TOKENS[session.userKey],
    isSilent: session.silent === (isWrite ? "writes" : "reads"),
    mustChangePassword: session.mustChangePassword,
  };
}
