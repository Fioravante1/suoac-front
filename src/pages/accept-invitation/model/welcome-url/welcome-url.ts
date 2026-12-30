import { routes } from "@/shared/config";

/** Mesma rota, sem token: o convite foi consumido e a URL nao deve carrega-lo. */
export const INVITATION_WELCOME_URL = `${routes.acceptInvitation}?status=bem-vindo`;
