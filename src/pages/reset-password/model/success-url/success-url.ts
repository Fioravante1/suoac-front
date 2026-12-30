import { routes } from "@/shared/config";

/** Mesma rota, sem token: a confirmacao nao precisa dele e nao deve carrega-lo. */
export const RESET_PASSWORD_SUCCESS_URL = `${routes.resetPassword}?status=sucesso`;
