/**
 * O `digest` do erro de sessao expirada. Em producao, o Next troca a mensagem do erro lancado por uma
 * Server Action, mas preserva o `digest`: e o que o navegador consegue reconhecer numa consulta.
 */
export const SESSION_EXPIRED_DIGEST = "SUOAC_SESSION_EXPIRED";
