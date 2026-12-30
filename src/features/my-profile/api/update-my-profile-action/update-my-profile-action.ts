"use server";

import { refresh } from "next/cache";

import type { UserProfile } from "@/entities/user";
import { endpoints, httpClient, HttpError } from "@/shared/api/http-client";
import { unavailableMessageOr } from "@/shared/api/request-timeout";
import { PASSWORD_CHANGE_REQUIRED_MESSAGE, SESSION_EXPIRED_MESSAGE } from "@/shared/auth";
import { updateSessionUser } from "@/shared/auth/session";
import { phoneDigits } from "@/shared/lib";

import { myProfileSchema } from "../../model/my-profile-schema";

export type MyProfileField = "name" | "phone";

export interface MyProfileFieldError {
  field: MyProfileField;
  message: string;
}

export interface UpdateMyProfileInput {
  name?: string;
  phone?: string;
}

export type UpdateMyProfileResult =
  | { ok: true; profile: UserProfile }
  | { ok: false; error: string; fields?: MyProfileFieldError[] };

const SAVE_ERROR_MESSAGE =
  "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.";

const PROFILE_FIELDS: ReadonlySet<string> = new Set<MyProfileField>(["name", "phone"]);

/**
 * Mensagens técnicas em inglês do `forbidNonWhitelisted` (ex.: janela de deploy com front antes do back)
 * não devem ser pintadas sob o campo: caem na faixa genérica em português.
 */
const NON_WHITELISTED_PATTERN = /should not exist/i;

function isProfileField(value: unknown): value is MyProfileField {
  return typeof value === "string" && PROFILE_FIELDS.has(value);
}

function deduplicateFieldErrors(errors: readonly MyProfileFieldError[]): MyProfileFieldError[] {
  const seen = new Set<MyProfileField>();

  return errors.filter((item) => {
    if (seen.has(item.field)) return false;
    seen.add(item.field);
    return true;
  });
}

function readApiFieldErrors(value: unknown): MyProfileFieldError[] {
  if (!Array.isArray(value)) return [];

  const parsed = value
    .filter(
      (item): item is { field: MyProfileField; message: string } =>
        typeof item === "object" &&
        item !== null &&
        isProfileField((item as { field?: unknown }).field) &&
        typeof (item as { message?: unknown }).message === "string" &&
        (item as { message: string }).message.trim().length > 0 &&
        !NON_WHITELISTED_PATTERN.test((item as { message: string }).message),
    )
    .map((item) => ({ field: item.field, message: item.message.trim() }));

  return deduplicateFieldErrors(parsed);
}

function mapError(error: unknown): UpdateMyProfileResult {
  if (!(error instanceof HttpError)) {
    return { ok: false, error: SAVE_ERROR_MESSAGE };
  }

  if (error.message === SESSION_EXPIRED_MESSAGE || error.status === 401) {
    return { ok: false, error: SESSION_EXPIRED_MESSAGE };
  }

  if (error.status === 403) {
    return { ok: false, error: PASSWORD_CHANGE_REQUIRED_MESSAGE };
  }

  if (error.status !== 400) {
    return { ok: false, error: unavailableMessageOr(error, SAVE_ERROR_MESSAGE) };
  }

  const fields = readApiFieldErrors(error.body?.fields);
  if (fields.length === 0) {
    return { ok: false, error: SAVE_ERROR_MESSAGE };
  }

  return { ok: false, error: fields[0].message, fields };
}

const partialProfileSchema = myProfileSchema.partial();

/**
 * Atualiza os campos alterados do próprio usuário (`PATCH /users/me`), sincroniza o cookie assinado
 * de sessão (`suoac-user`) e dispara `refresh()` para refletir o novo nome e iniciais na faixa e
 * na tela Mais no mesmo retorno.
 */
export async function updateMyProfileAction(input: UpdateMyProfileInput): Promise<UpdateMyProfileResult> {
  const parsed = partialProfileSchema.safeParse(input);

  if (!parsed.success) {
    const fields = deduplicateFieldErrors(
      parsed.error.issues
        .filter((issue) => isProfileField(issue.path[0]))
        .map((issue) => ({ field: issue.path[0] as MyProfileField, message: issue.message })),
    );

    return {
      ok: false,
      error: fields[0]?.message ?? SAVE_ERROR_MESSAGE,
      ...(fields.length > 0 ? { fields } : {}),
    };
  }

  const body: Record<string, unknown> = {};

  if (parsed.data.name !== undefined) {
    body.name = parsed.data.name;
  }

  if (parsed.data.phone !== undefined) {
    const digits = phoneDigits(parsed.data.phone);
    body.phone = digits.length > 0 ? digits : null;
  }

  let profile: UserProfile;

  try {
    profile = await httpClient<UserProfile>(endpoints.users.me, {
      method: "PATCH",
      body,
    });
  } catch (error) {
    return mapError(error);
  }

  // O perfil já foi salvo na API; eventual falha ao atualizar o cookie ou revalidar não desfaz a gravação.
  try {
    await updateSessionUser({ name: profile.name, email: profile.email });
    refresh();
  } catch {
    // Segue com sucesso; na próxima renovação de sessão o cookie volta a sincronizar.
  }

  return { ok: true, profile };
}
