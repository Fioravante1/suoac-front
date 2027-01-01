---
trigger: model_decision
description: Quando criar ou editar segmentos api/ e model/, src/shared/api/** ou src/shared/lib/** (TanStack Query, Server Actions, cliente HTTP e DTOs)
paths:
  - "src/**/api/**"
  - "src/**/model/**"
  - "src/shared/api/**"
  - "src/shared/lib/**"
---

# Server state, API e DTOs

### TanStack Query

- Query client central: `src/shared/api/query-client.ts`
- Provider: `src/app/providers/query-provider.tsx`
- Imports externos devem usar `src/shared/api/index.ts`

Quando queries reais forem criadas:

- Queries reutilizaveis por entidade ficam em `entities/{entity}/api`.
- Mutations ficam perto do caso de uso em `features/{feature}/api`.
- Infra comum fica em `shared/api`.

Exemplos:

```text
entities/event/api/event.queries.ts
features/register-payment/api/register-payment.mutation.ts
shared/api/query-client.ts
```

### Sessao e cache

O `QueryClient`, o cache do roteador e o estado das telas vivem na memoria da pagina. A navegacao
interna (`router.push`, `<Link>`, `redirect` de Server Action) preserva tudo isso; so a recarga
descarta. Numa aba que troca de conta, o que sobrar aparece para quem entrou depois.

**Fazer**

- Descartar todo o cache ao trocar de conta: quem abre ou encerra sessao termina em `hardNavigate`, de
  `@/shared/lib`. Vale para entrar, sair, aceitar convite, confirmar autocadastro, redefinir senha e
  sessao expirada. Para sair, use `SignOutForm` ou `signOut`, de `@/features/sign-in`.
- Quando a action que abre ou encerra a sessao precisa terminar em `redirect` (para o Next nao
  re-renderizar a tela atual com a sessao ja trocada), reconhecer a rejeicao com `isRedirectRejection` e
  chamar `hardNavigate` para o mesmo destino.
- Em chave de query nova, incluir o que muda a resposta alem do id do recurso: usuario, circuito ou
  congregacao. A recarga cobre a troca de conta; a chave cobre o resto da vida da pagina.
- Validar endereco vindo da URL ou do corpo da requisicao com `toInternalPath`, de
  `@/shared/lib/navigation`: ele interpreta com `new URL()`, compara a origem e devolve o caminho ja
  interpretado. `null` quer dizer destino recusado, e quem chama escolhe o destino padrao.

**Nao fazer**

- Nao usar `router.push`, `router.replace` ou `<Link>` para entrar em uma sessao nova.
- Nao trocar a recarga por `queryClient.clear()`: ele nao alcanca o cache do roteador nem o estado das
  telas, e uma consulta em andamento volta a preencher o cache depois da limpeza.
- Nao criar chave so com o id do evento quando a resposta depende do papel de quem pergunta.
- Nao validar endereco com `startsWith` ou expressao regular: o navegador normaliza o texto antes de
  segui-lo, e o que se checou deixa de ser o que ele abre.
- Nao guardar dado de conta em `localStorage`, `sessionStorage` ou no Service Worker: a recarga nao os
  limpa. Cookie que sobrevive a saida leva o id do dono e e conferido na leitura (`suoac-event`).

```ts
// Correto — a pagina recarrega, e o destino que veio da URL foi interpretado no servidor
const redirectTo = toInternalPath(returnUrl) ?? routes.dashboard; // na Server Action
hardNavigate(result.redirectTo); // no formulario

// Errado — o cache da conta anterior continua na memoria, e o texto e conferido antes de interpretado
const redirectTo = returnUrl.startsWith("/") ? returnUrl : routes.dashboard;
router.push(result.redirectTo);
```

```ts
// Correto — a resposta depende da congregacao, e a chave diz isso
queryKey: ["event-passengers", eventId, { congregationId, page }];

// Errado — duas pessoas que recebem respostas diferentes dividem a mesma entrada
queryKey: ["event-passengers", eventId, page];
```

### Renovacao da sessao e varias abas

O mesmo usuario tem varias abas, que dividem os cookies: renovar, sair e trocar de conta afetam todas.
O token de acesso vence em 15 minutos, e a API aceita cada token de renovacao **uma vez**: quando duas
abas renovam juntas, uma e recusada sem que a sessao tenha acabado.

Quem renova e o proxy (`renewSession`, de `@/shared/auth/session-renewal`), **antes** de a Server Action
ou a exportacao rodar. Ele responde `307` para o mesmo endereco, e o navegador refaz a requisicao com os
cookies que tiver naquele instante. Isso e necessario porque cada requisicao so enxerga os cookies que
vieram nela: reler `cookies()` no servidor nunca traz os que outra aba acabou de receber. E e seguro
porque nada rodou ainda.

As leituras de uma tela saem juntas e dividem **uma** renovacao, porque a API limita as chamadas de
renovacao por IP. O `fetchRead` pede ao proxy que nao renove por ele; com o token vencido, recebe
`SUOAC_RENEWAL_REQUIRED`, chama `/api/auth/renewal` uma vez por navegador (`renewOnce`) e tenta de novo.

**Fazer**

- Deixar a renovacao com o proxy. O `matcher` do `proxy.ts` ja cobre Server Actions e todo o `/api`.
- Ler rota interna sempre por `fetchRead`: um `fetch` solto renova sozinho e volta a multiplicar as chamadas.
- Tratar recusa e falta de resposta como coisas diferentes: `refused` pode ser outra aba que renovou
  antes, e `unavailable` nao diz nada sobre a sessao.
- Tela privada nova fora do layout `(private)` monta o `AccountGuard`, de `@/shared/auth`: ele avisa as
  outras abas da conta que entrou, recarrega a parada quando a conta muda e a leva a entrada quando a
  pessoa sai. As telas do layout ja o tem, pelo `SessionGuard`.
- Reconhecer erro no navegador pelo `digest` (`isSessionExpiredError`, `isApiUnavailableError`): em producao
  o Next troca a mensagem do erro lancado por Server Action e preserva o `digest`. Na leitura por rota, o
  `ReadError` o preenche com o `code` da resposta.

**Nao fazer**

- Nao apagar os cookies de sessao na primeira recusa de renovacao: isso apaga os que a outra aba recebeu.
  So `renewSession` conclui que a sessao acabou, depois da ultima tentativa.
- Nao refazer requisicao com cookies que passaram a ser de outra conta: a pagina recarrega.
- Nao mandar nada alem do id da conta no aviso entre abas nem no cookie `suoac-account`, e nao usar esse
  cookie para autorizar: o navegador o le e pode altera-lo.
- Nao repetir alteracao por conta propria. So a recusada com `401` antes de ter efeito pode ser refeita.

### Leitura por Route Handler

O navegador despacha **uma Server Action por vez**: seis consultas viram fila, e um clique espera atras
delas. Rotas saem juntas. Por isso a leitura do navegador e uma rota `GET`, e a Server Action fica para
alterar dados. As consultas que ainda usam `"use server"` sao so das telas antigas e saem com elas (SUC-114).

**Fazer**

- Usar Server Action so para alterar dados.
- Ler por Route Handler no `queryFn`: `fetchRead(readPaths.x.y(id))`, de `@/shared/api`.
- Pôr a funcao de servidor e o handler no arquivo de consulta (`*-query.ts` ou `*.queries.ts`), com
  `import "server-only"`. O handler nasce de `createReadHandler` (`@/shared/api/read-handler`), que confere a
  sessao, valida os parametros, responde sem cache e devolve o erro como `{ statusCode, message, code? }`.
- Declarar no schema cada parametro aceito: identificador com `readIdSchema`, pagina com `readPageSchema`,
  busca com `readSearchSchema`. O que nao estiver no schema e descartado.
- Antes de gravar com `setQueryData` o que uma alteracao devolveu, chamar `cancelQueries` da mesma chave: a
  leitura que saiu antes pode responder depois e trazer o valor antigo.

**Nao fazer**

- Nao colocar `"use server"` em arquivo de consulta.
- Nao deixar resposta com dado pessoal ser guardada em cache (navegador, intermediario ou Service Worker).
- Nao criar rota que repasse caminho ou parametro livre para a API: cada rota le um recurso conhecido.
- Nao exportar pelo `index.ts` da entidade a funcao de servidor nem o handler: o navegador importaria
  codigo `server-only`.

```ts
// Correto — event-detail-query.ts (servidor), app/api/events/[eventId]/route.ts e event-detail-options.ts
export const eventHandler = createReadHandler(z.object({ eventId: readIdSchema }), ({ eventId }) =>
  fetchEvent(eventId),
);
export { eventHandler as GET } from "@/entities/event/api/event-detail-query/event-detail-query";
queryFn: () => fetchRead<Event>(readPaths.events.detail(eventId));

// Errado — uma Server Action no queryFn entra na fila
queryFn: () => fetchEventAction(eventId);
```

### Tempo limite

**Fazer**

- Chamar a API sempre por `httpClient` ou `httpClientRaw`. O prazo e de 15 segundos para a chamada
  inteira: cabecalho, corpo, renovacao e repeticao.
- Passar `timeoutMs: EXPORT_TIMEOUT_MS` (60 segundos) na exportacao de PDF e planilha.
- Na Server Action que troca a mensagem da API por uma propria, usar `unavailableMessageOr(error,
mensagem)`: sem resposta, a alteracao pode ter sido salva, e a tela precisa dizer isso.

**Nao fazer**

- Nao chamar `fetch` para a API sem `signal` com prazo.
- Nao repetir o que estourou o prazo: a consulta ja fez a pessoa esperar, e a alteracao pode ter sido
  gravada.

```ts
// Correto — quem nao teve resposta e avisado para conferir antes de tentar de novo
return { status: "error", message: unavailableMessageOr(error, GENERIC_ERROR) };

// Errado — a senha pode ter mudado, e a mensagem manda repetir com a antiga
return { status: "error", message: "Não foi possível alterar a senha. Tente novamente." };
```

### Invalidacao de cache e atualizacao do Dashboard

- Toda mutation deve invalidar as queries cujo dado ela alterou. Apos `mutateAsync`/`mutate` com
  sucesso, chame `queryClient.invalidateQueries({ queryKey: queryKeys.X })` para cada conjunto de
  dados afetado. Nao confie em `staleTime` para "consertar sozinho": com `refetchOnWindowFocus`
  desligado e `staleTime` de 60s, dados em cache permanecem defasados ate o usuario recarregar.
- **O Dashboard agrega dados produzidos em outras telas** (inscricoes, pagamentos, dias, etc.). Por
  isso vale a regra obrigatoria: **sempre que uma acao em qualquer lugar do sistema alterar um dado
  que o Dashboard exibe ou agrega, a mutation correspondente deve invalidar `queryKeys.dashboard.all`**
  (alem das queries diretas da propria tela).
- Isso inclui, no minimo: inscrever/remover passageiro em evento, editar dias da inscricao, registrar
  ou remover pagamento, e qualquer mudanca em valores financeiros, contagens ou status que componham
  os cards/graficos do Dashboard. Na duvida sobre se um dado aparece no Dashboard, invalide.
- O Dashboard normalmente esta fora de tela no momento da acao. `invalidateQueries` marca a query
  como stale e o refetch acontece ao remontar (quando o usuario volta), entao a invalidacao funciona
  mesmo sem a tela montada — nao tente "atualizar na mao" nem forcar navegacao.
- As chaves que cada mudanca deixa velhas ficam em uma funcao de `shared/api/cache-changes`, usada por
  todas as telas que fazem a mudanca. Consulta nova que mostra o dado entra nessa funcao.

```ts
// Correto — a mesma funcao para todas as telas que inscrevem ou removem
invalidateEnrollmentChanged(queryClient, eventId);

// Errado — a proxima tela copia a lista e esquece uma chave
queryClient.invalidateQueries({ queryKey: queryKeys.eventPassengers.all });
queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
```

### Acoes de alteracao

**Fazer**

- Escrever toda Server Action de alteracao com `runAction`, de `@/shared/api/run-action`, e um esquema
  Zod: ela e porta publica e recebe qualquer valor. `actionId` e `actionPayload`, de `@/shared/api`,
  cobrem o identificador e o corpo. O esquema recusa so o que a API ja recusaria.
- Por a mutacao, o aviso e a invalidacao em um hook da feature (`useRegisterPaymentMutation`). O que e da
  tela, como fechar o modal, entra por callback.
- Identificar o erro por `code`: passar a falha inteira a `showServerError` e `redirectOnAuthError`.
- Repassar arquivo da API com `proxyFileResponse`, de `@/shared/api/proxy-file-response`.

**Nao fazer**

- Nao usar `useMutation` direto em pagina ou widget.
- Nao listar chaves de cache a mao em cada tela.
- Nao comparar texto de mensagem para decidir comportamento: o texto muda, o `code` nao.
- Nao usar `as unknown as` para enviar o corpo: derive o tipo do esquema com `z.infer`.
- Nao renovar sessao nem repetir chamada dentro da acao.

```ts
// Correto — entrada validada, e a falha ja vem com `code`
const deletePaymentAction = async (paymentId: string) =>
  runAction({
    schema: actionId("Pagamento inválido."),
    input: paymentId,
    handler: (id) => httpClient<void>(endpoints.payments.delete(id), { method: "DELETE" }),
    failureMessage: "Não foi possível remover o pagamento.",
  });

// Errado — o tipo so vale em compilacao, e a tela so tem o texto para decidir
await httpClient(endpoints.payments.create(id), {
  method: "POST",
  body: payload as unknown as Record<string, unknown>,
});
if (result.error === "Sessão expirada. Faça login novamente.") router.push("/login");
```

### Paginacao

- Listas paginadas devem usar `usePagination` de `@/shared/lib` em vez de `useState(1)` local para controlar pagina. Use `setPage` como handler de `Pagination` e `reset()` quando filtros, busca ou contexto da lista precisarem voltar para a primeira pagina.

### Formatadores reutilizaveis

- Formatadores genericos e reutilizaveis devem ficar em bibliotecas focadas dentro de `shared/lib`, como `shared/lib/date` e `shared/lib/currency`, e ser consumidos via `@/shared/lib`. Nao duplique `Intl.DateTimeFormat` ou `Intl.NumberFormat` em pages, widgets, features ou entities quando o formato for compartilhado.

### HTTP Client

- O cliente HTTP fica em `src/shared/api/http-client/`.
- Paths de API sao valores de dominio e devem ser centralizados em `endpoints.ts`, nunca usados
  como strings soltas no codigo. Novos endpoints devem ser adicionados ao objeto `endpoints`.

```ts
// Correto
import { httpClient, endpoints } from "@/shared/api/http-client";
await httpClient(endpoints.auth.login, { method: "POST", body });

// Errado
await httpClient("/auth/login", { method: "POST", body });
```

- Metodos HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) sao um conjunto fixo e padrao do
  protocolo. Devem ser usados como string literal diretamente, sem constantes ou enums. O tipo
  `HttpMethod` no client ja restringe os valores aceitos em compilacao.

```ts
// Correto — string literal restrita pelo tipo HttpMethod
await httpClient(endpoints.auth.login, { method: "POST", body });

// Errado — nao criar objetos/enums para metodos HTTP
HttpMethod.POST; // desnecessario
```

### Contrato da API

`src/shared/api/contract/` guarda a copia do OpenAPI do back (`openapi.json`) e os tipos gerados dela
(`api-schema.ts`). `yarn api:sync` atualiza os dois a partir da `develop` do back; com um caminho
(`yarn api:sync ../suoac-back/docs/openapi.json`), a partir de um contrato ainda nao publicado.

**Fazer**

- Mudou a API: exportar o contrato no back, rodar `yarn api:sync` e levar os dois arquivos no mesmo commit do codigo
  que usa a mudanca. O CI acusa tipo gerado que nao corresponde a copia; copia atras da `develop` do back so gera aviso.
- Importar o DTO gerado, por `ApiSchemas` num `*.dto.ts`, e mapear para o model da entidade. Se os formatos sao iguais,
  `DtoFor<Model, Dto>` dispensa o mapper e quebra o typecheck quando a API deixa de atender ao model.
- Resposta que aparece como `Record<string, never>` ainda nao esta descrita no back: descrever la primeiro
  (`swagger.md` do back). Ate hoje estao descritos sessao, usuarios, eventos, dias e inscritos.

**Nao fazer**

- Nao escrever a mao o formato de uma resposta da API.
- Nao editar `openapi.json` nem `api-schema.ts`.
- Nao usar `ApiSchemas` em componente: la chega o model.

```ts
// Correto
export type EventDto = DtoFor<Event, ApiSchemas["EventWithDaysResponse"]>;

// Errado — a API muda e nada acusa
export interface EventDto {
  id: string;
  title: string;
}
```

### DTOs, Models e Valores de Dominio

- DTO e a forma do backend, e vem dos tipos gerados (ver "Contrato da API").
- Model e a forma usada no frontend.
- DTOs e mappers devem ficar perto do request que os consome.
- Nao espalhe tipos de backend por componentes.
- Nao crie `shared/types`.
- Valores de dominio fechados devem ter uma unica fonte de verdade na entidade dona do conceito,
  normalmente em `entities/{entity}/model`, e devem ser expostos pela Public API da entidade.
- Status, tipos, estados, papeis especificos de dominio, labels e variantes visuais derivadas desses
  valores nao devem ficar como strings soltas em pages, features, widgets ou testes. Crie constantes
  tipadas como `EVENT_STATUSES`, `EVENT_TYPES`, `EVENT_STATUS_LABELS` e `EVENT_STATUS_BADGE_VARIANTS`
  no model da entidade correspondente.
- Use essas constantes em schemas Zod, DTO mappers, Server Actions, componentes e testes. Assim, o
  contrato do dominio fica centralizado e mudancas futuras nao exigem procurar literais espalhados.
- Excecao: metodos HTTP continuam sendo string literals diretamente, conforme regra da secao HTTP
  Client. Eles pertencem ao protocolo, nao ao dominio SUOAC.
