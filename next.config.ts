import type { NextConfig } from "next";

/**
 * Headers de segurança estáticos, aplicados a todas as respostas.
 *
 * O `Content-Security-Policy` NÃO fica aqui: ele depende de um nonce por
 * requisição e é gerado no `proxy.ts`. Os headers abaixo são fixos e independem
 * da requisição.
 */
const securityHeaders = [
  // Força HTTPS em acessos futuros (2 anos), incluindo subdomínios.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Defesa contra clickjacking (complementa frame-ancestors da CSP; cobre browsers antigos).
  { key: "X-Frame-Options", value: "DENY" },
  // Impede MIME sniffing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Limita o vazamento de URL no header Referer para origens externas.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Desliga APIs sensíveis do navegador que o app não usa.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

/**
 * As rotas de redefinição de senha e de aceite de convite carregam o token no
 * próprio endereço.
 *
 * O link chega por e-mail montado pelo backend, como
 * `${FRONTEND_URL}/reset-password?token=…`, então o token na URL é parte do
 * contrato e não dá para mover para outro lugar. O que dá para fazer é impedir
 * que ele saia da página: com `strict-origin-when-cross-origin`, requisição
 * **de mesma origem** leva a URL inteira no `Referer` — e toda imagem e todo
 * chunk de `/_next/static` que a página carrega é de mesma origem. O token
 * entraria no log de acesso do próprio servidor.
 *
 * `no-referrer` corta isso. Nada nas telas depende de `Referer`: a proteção de
 * CSRF das Server Actions compara `Origin`, não `Referer`.
 */
const tokenPageHeaders = [{ key: "Referrer-Policy", value: "no-referrer" }];

/**
 * O Service Worker nunca deve ficar em cache HTTP: o navegador precisa checar
 * novas versões do `/sw.js` a cada navegação para atualizar ou descartar caches
 * antigos de assets estáticos (SUC-84).
 */
const serviceWorkerHeaders = [
  { key: "Content-Type", value: "application/javascript; charset=utf-8" },
  { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
  { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      /*
       * Depois da regra geral de proposito: quando duas regras casam o mesmo
       * caminho e a mesma chave, a ultima vence.
       */
      {
        source: "/reset-password",
        headers: tokenPageHeaders,
      },
      {
        source: "/accept-invitation",
        headers: tokenPageHeaders,
      },
      {
        source: "/sw.js",
        headers: serviceWorkerHeaders,
      },
    ];
  },
};

export default nextConfig;
