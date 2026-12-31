import type { ApiSchemas } from "@/shared/api";

/** `GET /auth/password-change-context`: o que o modal de alterar senha precisa saber antes de abrir. */
export type PasswordChangeContext = ApiSchemas["PasswordChangeContextResponse"];
