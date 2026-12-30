import "server-only";

import { cookies } from "next/headers";

import { ACCOUNT_COOKIE } from "../constants";

import { signSession, unsignSession } from "./session-signature";
import type { UserRole } from "./user-role";

export type { UserRole };

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  circuitId: string;
  congregationId: string | null;
  /** Troca de senha obrigatória no primeiro acesso. Ausência é tratada como `false`. */
  mustChangePassword?: boolean;
}

const ACCESS_TOKEN_COOKIE = "suoac-access-token";
const REFRESH_TOKEN_COOKIE = "suoac-refresh-token";
const USER_COOKIE = "suoac-user";

/**
 * Duração da sessão, como o backend a informa (SUC-39).
 *
 * - `extended`: "Manter conectado". Os cookies persistem por `refreshExpiresIn`
 *   segundos e sobrevivem ao fechamento do navegador.
 * - padrão: cookies de sessão, sem `maxAge`; somem quando o navegador fecha.
 */
export interface SessionLifetime {
  extended: boolean;
  /** Tempo de vida do refresh token, em segundos. */
  refreshExpiresIn: number;
}

const STANDARD_LIFETIME: SessionLifetime = { extended: false, refreshExpiresIn: 7 * 24 * 60 * 60 };
const EXTENDED_FALLBACK_SECONDS = 30 * 24 * 60 * 60;

/**
 * Envelope interno gravado em `suoac-user`. O campo `sessionExpiresAt` só entra em sessões
 * estendidas para que `updateSessionUser` regrave o cookie com o tempo restante exato;
 * `getSession` sempre o remove antes de devolver `SessionUser`.
 */
type StoredSession = SessionUser & {
  sessionExpiresAt?: number;
};

/**
 * Lê o modo da sessão da resposta de autenticação. Resposta sem os campos (backend
 * antigo, fluxo que só emite sessão padrão) vale como padrão: na dúvida, o cookie
 * que some ao fechar o navegador, nunca o que persiste.
 */
export function toSessionLifetime(response: { extendedSession?: boolean; refreshExpiresIn?: number }): SessionLifetime {
  const { extendedSession, refreshExpiresIn } = response;

  if (extendedSession !== true || !Number.isInteger(refreshExpiresIn) || (refreshExpiresIn ?? 0) <= 0) {
    return STANDARD_LIFETIME;
  }

  return { extended: true, refreshExpiresIn: refreshExpiresIn as number };
}

function cookieOptions(lifetime: SessionLifetime): {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge?: number;
} {
  return {
    // Todos os cookies de sessão são httpOnly, menos o que só leva o id da conta (`ACCOUNT_COOKIE`): tokens nunca devem ser lidos por JS,
    // e o cookie de usuário chega ao client via prop do AuthProvider (server-side),
    // sem precisar de leitura no navegador.
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(lifetime.extended && { maxAge: lifetime.refreshExpiresIn }),
  };
}

function isExtendedAccessToken(token: string | undefined): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { extended?: unknown };
    return payload.extended === true;
  } catch {
    return false;
  }
}

async function readStoredSession(): Promise<StoredSession | null> {
  const cookieStore = await cookies();
  const userCookie = cookieStore.get(USER_COOKIE);

  if (!userCookie?.value) {
    return null;
  }

  const payload = await unsignSession(userCookie.value);

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload) as StoredSession;
  } catch {
    return null;
  }
}

export async function createSession(
  accessToken: string,
  refreshToken: string,
  user: SessionUser,
  lifetime: SessionLifetime = STANDARD_LIFETIME,
): Promise<void> {
  const cookieStore = await cookies();

  const stored: StoredSession = lifetime.extended
    ? { ...user, sessionExpiresAt: Date.now() + lifetime.refreshExpiresIn * 1000 }
    : user;

  // O cookie de usuário é assinado (HMAC) para ser à prova de adulteração: impede que
  // o circuitId/role sejam editados no navegador para escalar acesso. Ver session-signature.
  const signedUser = await signSession(JSON.stringify(stored));

  const options = cookieOptions(lifetime);

  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, options);
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, options);
  cookieStore.set(USER_COOKIE, signedUser, options);
  cookieStore.set(ACCOUNT_COOKIE, user.id, { ...options, httpOnly: false });
}

function stripSessionMetadata(stored: StoredSession): SessionUser {
  const user: StoredSession = { ...stored };
  delete user.sessionExpiresAt;
  return user;
}

export async function getSession(): Promise<SessionUser | null> {
  const stored = await readStoredSession();

  if (!stored) {
    return null;
  }

  return stripSessionMetadata(stored);
}

/**
 * Atualiza campos do usuário no cookie assinado `suoac-user` sem reemitir tokens,
 * preservando o modo de duração da sessão ("Manter conectado" ou cookie de sessão).
 */
export async function updateSessionUser(patch: Partial<Pick<SessionUser, "name" | "email">>): Promise<boolean> {
  const stored = await readStoredSession();

  if (!stored) {
    return false;
  }

  const cookieStore = await cookies();
  const now = Date.now();
  const hasStoredExpiry = typeof stored.sessionExpiresAt === "number" && Number.isFinite(stored.sessionExpiresAt);
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  let lifetime: SessionLifetime = STANDARD_LIFETIME;
  let nextExpiresAt: number | undefined;

  if (hasStoredExpiry) {
    const remainingSeconds = Math.max(1, Math.floor(((stored.sessionExpiresAt as number) - now) / 1000));
    lifetime = { extended: true, refreshExpiresIn: remainingSeconds };
    nextExpiresAt = stored.sessionExpiresAt;
  } else if (isExtendedAccessToken(accessToken)) {
    // Sessões abertas antes do `sessionExpiresAt` existir: preserva a persistência usando a marca do JWT.
    lifetime = { extended: true, refreshExpiresIn: EXTENDED_FALLBACK_SECONDS };
    nextExpiresAt = now + EXTENDED_FALLBACK_SECONDS * 1000;
  }

  const currentUser = stripSessionMetadata(stored);
  const nextStored: StoredSession = {
    ...currentUser,
    ...(patch.name !== undefined && { name: patch.name }),
    ...(patch.email !== undefined && { email: patch.email }),
    ...(nextExpiresAt !== undefined && { sessionExpiresAt: nextExpiresAt }),
  };

  const signedUser = await signSession(JSON.stringify(nextStored));
  cookieStore.set(USER_COOKIE, signedUser, cookieOptions(lifetime));

  return true;
}

export async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  cookieStore.delete(USER_COOKIE);
  cookieStore.delete(ACCOUNT_COOKIE);
}

export async function hasSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.has(ACCESS_TOKEN_COOKIE);
}
