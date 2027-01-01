/**
 * O combinado entre a leitura do navegador (`fetchRead`) e o proxy (`renewSession`), para as leituras de uma
 * tela dividirem uma renovacao: a que leva o cabecalho nao renova por conta propria. Com o token vencido,
 * recebe `401` com este `code` e o endereco para tentar de novo depois de renovar.
 */
export const DEFER_RENEWAL_HEADER = "x-suoac-defer-renewal";

export const RENEWAL_REQUIRED_CODE = "SUOAC_RENEWAL_REQUIRED";
