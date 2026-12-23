import { createServer } from "node:http";

import {
  CIRCUITS,
  CONGREGATIONS,
  CIRCUIT_EMPTY_ID,
  CIRCUIT_EVENT_IDS,
  CIRCUIT_ID,
  CIRCUIT_SUMMARIES,
  CONG_JARDIM_ID,
  USERS,
  listCongregations,
  EVENTS,
  EVENT_E2E_CLOSE_ID,
  EVENT_E2E_FINALIZE_ID,
  EVENT_OPEN_ID,
  TOKENS,
  buildCongregationStatus,
  buildDashboard,
  buildFinancialSummary,
  buildOccupancy,
  buildPassengerPage,
  buildRefundsSummary,
} from "./shell-fixtures.mjs";

const port = Number(process.env.E2E_API_PORT ?? "3101");
const passwordResetRequests = [];
const passwordResets = [];
/** Onibus cadastrados pelos testes; nenhum evento da API simulada comeca com algum. */
const createdBuses = [];

/*
 * O estado do token e decidido pelo proprio valor dele, nao por estado guardado
 * no servidor. Assim cada teste escolhe o cenario pela URL que visita, sem
 * ordem entre testes nem passo de preparacao — e a suite roda em paralelo.
 *
 * Os valores nao imitam o formato real (hex de tamanho fixo): o alvo aqui e o
 * comportamento do frontend diante de cada resposta, e token legivel faz o teste
 * dizer o que testa. O formato real e validado pelo DTO do backend, que tem
 * teste proprio la.
 */
const TOKEN_BEHAVIOR = {
  "token-valido": { verify: 204, reset: 204 },
  "token-expirado": { verify: 410, reset: 410 },
  "token-usado": { verify: 409, reset: 409 },
  "token-invalido": { verify: 400, reset: 400 },
  "token-instavel": { verify: 500, reset: 500 },
  // Passa na abertura e e recusado no envio: e a aba que ficou aberta ate o link
  // vencer, ou o link usado em outro dispositivo nesse meio-tempo.
  "token-vence-na-aba": { verify: 204, reset: 410 },
  /*
   * Tokens validos proprios de cada teste que inspeciona o que foi enviado. A
   * suite roda em paralelo contra este mesmo servidor, entao o token e o que
   * identifica o teste no registro — por isso nenhum teste limpa o registro, o
   * que apagaria o do vizinho.
   */
  "token-nao-relido": { verify: 204, reset: 204 },
  "token-politica": { verify: 204, reset: 204 },
  /*
   * Unico token que **consome**: depois de redefinido, a verificacao passa a
   * responder `409`, como o backend faz ao gravar `usedAt`. Fica opt-in porque
   * tornar isso geral quebraria o paralelismo — `token-valido` e visitado por
   * varios testes ao mesmo tempo, e o primeiro a redefinir derrubaria os outros.
   */
  "token-consumivel": { verify: 204, reset: 204, consumable: true },
};

/** Tokens ja gastos, para a verificacao seguinte recusa-los. */
const consumedTokens = new Set();

function sendJson(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function sendEmpty(response, status) {
  response.writeHead(status);
  response.end();
}

/**
 * Corpo invalido vira `null`, nao excecao.
 *
 * Sem isto, um POST sem corpo estoura dentro do handler assincrono: a rejeicao
 * nao tratada derruba o processo do mock e leva junto todos os testes que ainda
 * faltavam, sem mensagem que explique o que houve.
 */
async function readJson(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

/** `400` para token desconhecido e o que o backend faz com token que nao existe. */
function statusForToken(token, endpoint) {
  if (endpoint === "verify" && consumedTokens.has(token)) return 409;

  return TOKEN_BEHAVIOR[token]?.[endpoint] ?? 400;
}

/*
 * Estado mutavel do shell novo, restrito a dois ids exclusivos de teste: cada um
 * so e escrito por um teste, entao a suite roda em paralelo sem um derrubar o
 * outro. Todo o resto do shell e leitura de dado imutavel. O teste restaura o
 * estado inicial no comeco (`DELETE /__e2e-state/:id`), nao no fim, para um teste
 * interrompido nao deixar sujeira para a proxima execucao.
 */
const mutableEventStatuses = new Map([[EVENT_E2E_CLOSE_ID, { status: "OPEN", registrationClosedAt: null }]]);
const mutableCongregationListStatuses = new Map([[EVENT_E2E_FINALIZE_ID, "PENDING"]]);
/** Listas que alguem ja finalizou ou reabriu: so as que ninguem tocou voltam sem `id`. */
const touchedLists = new Set();
/**
 * Quantas vezes `POST /auth/logout` chegou, por token de acesso. Cada teste de saida usa um
 * token proprio, para um nao contar a saida do outro.
 */
const logoutsByToken = new Map();
/** Eventos criados em testes E2E do formulário de evento, indexados por id para leitura imediata. */
const createdEvents = [];
const createdEventsById = new Map();
let createdEventSeq = 100;

function resetMutableState(id) {
  if (id === EVENT_E2E_CLOSE_ID) mutableEventStatuses.set(id, { status: "OPEN", registrationClosedAt: null });
  if (id === EVENT_E2E_FINALIZE_ID) {
    mutableCongregationListStatuses.set(id, "PENDING");
    touchedLists.delete(id);
  }
}

function readToken(request) {
  return request.headers.authorization?.replace(/^Bearer /, "") ?? null;
}

function isCongregationToken(token) {
  return token === TOKENS.congregationCoordinator || token === TOKENS.congregationAssistant;
}

/** A congregacao do usuario, para os tokens de congregacao; `null` para o circuito, que ve todas. */
function readCongregationScope(token) {
  if (token === TOKENS.congregationCoordinator) return USERS.congregationCoordinator.congregationId;
  if (token === TOKENS.congregationAssistant) return USERS.congregationAssistant.congregationId;

  return null;
}

/** O evento como a API o devolve, com o status que o servidor guardou para os ids mutaveis. */
function endOfDaySaoPauloUtc(dateStr) {
  const nextDay = new Date(`${dateStr}T00:00:00.000Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return `${nextDay.toISOString().slice(0, 10)}T02:59:59.999Z`;
}

function readEvent(eventId) {
  const event = EVENTS[eventId] ?? createdEventsById.get(eventId);

  if (!event) return null;

  return { ...event, ...mutableEventStatuses.get(eventId) };
}

function paginate(items, url) {
  const page = Number(url.searchParams.get("page") ?? "1");
  const limit = Number(url.searchParams.get("limit") ?? "10");
  const first = (page - 1) * limit;

  return {
    data: items.slice(first, first + limit),
    meta: { total: items.length, page, limit, totalPages: Math.max(1, Math.ceil(items.length / limit)) },
  };
}

function readListStatus(eventId) {
  return mutableCongregationListStatuses.get(eventId) ?? "PENDING";
}

/**
 * As rotas autenticadas do shell novo. Devolve `true` quando atendeu a requisicao.
 * A API real escopa pelo JWT; aqui o token faz o mesmo papel, de forma simples.
 */
async function handleShellRoute(request, response, url) {
  const { method } = request;
  const token = readToken(request);
  const path = url.pathname;
  const match = (pattern) => path.match(pattern);
  let params;

  if (method === "GET" && path === "/circuits/me") {
    sendJson(response, 200, CIRCUITS[token === TOKENS.circuitEmptyCoordinator ? CIRCUIT_EMPTY_ID : CIRCUIT_ID]);
    return true;
  }

  if (method === "GET" && (params = match(/^\/circuits\/([^/]+)\/summary$/))) {
    sendJson(response, 200, CIRCUIT_SUMMARIES[params[1]] ?? CIRCUIT_SUMMARIES[CIRCUIT_ID]);
    return true;
  }

  if (method === "GET" && (params = match(/^\/circuits\/([^/]+)\/events\/current$/))) {
    if (params[1] === CIRCUIT_EMPTY_ID) {
      sendEmpty(response, 204);
      return true;
    }

    sendJson(response, 200, readEvent(EVENT_OPEN_ID));
    return true;
  }

  if (method === "GET" && (params = match(/^\/circuits\/([^/]+)\/events$/))) {
    const status = url.searchParams.get("status");
    const events = (CIRCUIT_EVENT_IDS[params[1]] ?? [])
      .map(readEvent)
      .filter((event) => !(isCongregationToken(token) && event.status === "DRAFT"))
      .filter((event) => !status || event.status === status);

    sendJson(response, 200, paginate(events, url));
    return true;
  }

  if (method === "POST" && (params = match(/^\/circuits\/([^/]+)\/events$/))) {
    const body = await readJson(request);

    if (!body) {
      sendJson(response, 400, { message: "Corpo inválido." });
      return true;
    }

    const id = `40000000-0000-4000-8000-${String(createdEventSeq++).padStart(12, "0")}`;
    const created = {
      id,
      title: body.title,
      type: body.type,
      ticketPrice: Number(body.ticketPrice).toFixed(2),
      status: "DRAFT",
      registrationDeadline: endOfDaySaoPauloUtc(body.registrationDeadline),
      paymentDeadline: endOfDaySaoPauloUtc(body.paymentDeadline),
      venue: body.venue,
      address: null,
      city: null,
      state: null,
      observations: body.observations ?? null,
      allCongregations: body.allCongregations ?? true,
      congregationIds: body.allCongregations === false ? (body.congregationIds ?? []) : [],
      publishedAt: null,
      registrationClosedAt: null,
      cancelledAt: null,
      cancelledBy: null,
      circuitId: params[1],
      createdById: USERS.circuitCoordinator.id,
      createdAt: "2026-10-07T15:00:00.000Z",
      updatedAt: "2026-10-07T15:00:00.000Z",
      days: (body.days ?? []).map((day, index) => ({
        id: `50000000-0000-4000-8000-${id.slice(-6)}${String(index + 1).padStart(6, "0")}`,
        dayNumber: index + 1,
        date: `${day.date}T00:00:00.000Z`,
        label: "",
        departureTime: day.departureTime,
        returnTime: day.returnTime,
        status: "ACTIVE",
        eventId: id,
      })),
    };

    createdEvents.push({ circuitId: params[1], body });
    createdEventsById.set(id, created);
    sendJson(response, 201, created);
    return true;
  }

  if (method === "GET" && path === "/__created-events") {
    sendJson(response, 200, { createdEvents });
    return true;
  }

  if (method === "GET" && (params = match(/^\/circuits\/([^/]+)\/congregations$/))) {
    sendJson(response, 200, paginate(listCongregations(params[1]), url));
    return true;
  }

  if (method === "GET" && (params = match(/^\/congregations\/([^/]+)$/))) {
    const congregation = CONGREGATIONS[params[1]];

    if (!congregation) {
      sendJson(response, 404, { message: "Congregação não encontrada." });
      return true;
    }

    sendJson(response, 200, congregation);
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)$/))) {
    const event = readEvent(params[1]);

    // Rascunho e invisivel para quem e da congregacao: a API responde como se nao existisse.
    if (!event || (isCongregationToken(token) && event.status === "DRAFT")) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, event);
    return true;
  }

  if (method === "PATCH" && (params = match(/^\/events\/([^/]+)\/status$/))) {
    const body = await readJson(request);

    // Escrita em dado compartilhado tem de falhar alto: so o evento exclusivo do teste aceita mudar.
    if (!mutableEventStatuses.has(params[1])) {
      sendJson(response, 409, { message: "Este evento da API simulada não aceita mudança de status." });
      return true;
    }

    if (!body?.status) {
      sendJson(response, 400, { message: "Status inválido." });
      return true;
    }

    // Como `registrationMilestones` do backend: encerrar grava o marco, reabrir o apaga.
    mutableEventStatuses.set(params[1], {
      status: body.status,
      registrationClosedAt: body.status === "CLOSED" ? new Date().toISOString() : null,
    });
    sendJson(response, 200, readEvent(params[1]));
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/dashboard$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, buildDashboard(event, url.searchParams.get("congregationId"), readListStatus(params[1])));
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/passengers$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    const page = Number(url.searchParams.get("page") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "10");

    // Como a API: quem e da congregacao so recebe os inscritos da propria.
    sendJson(response, 200, buildPassengerPage(event, page, limit, readCongregationScope(token)));
    return true;
  }

  if (method === "GET" && (params = match(/^\/congregations\/([^/]+)\/team$/))) {
    const congregation = CONGREGATIONS[params[1]];

    if (!congregation) {
      sendJson(response, 404, { message: "Congregação não encontrada." });
      return true;
    }

    sendJson(response, 200, {
      congregation: { id: congregation.id, name: congregation.name, code: congregation.code },
      coordinator: {
        id: USERS.congregationCoordinator.id,
        name: USERS.congregationCoordinator.name,
        email: USERS.congregationCoordinator.email,
        phone: "19999990000",
        createdAt: "2026-09-21T10:00:00.000Z",
      },
      assistant: null,
      pendingInvitation: null,
    });
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/occupancy$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, buildOccupancy(event, createdBuses));
    return true;
  }

  if (method === "POST" && (params = match(/^\/events\/([^/]+)\/buses$/))) {
    const { eventDayIds, quantity, label } = await readJson(request);
    const created = eventDayIds.flatMap((eventDayId) => {
      const lastNumber = createdBuses.filter((bus) => bus.eventDayId === eventDayId).length;

      return Array.from({ length: quantity }, (_, index) => ({
        id: `${eventDayId}-bus-${lastNumber + index + 1}`,
        eventDayId,
        number: lastNumber + index + 1,
        capacity: 46,
        label: label ?? null,
      }));
    });

    createdBuses.push(...created);
    sendJson(response, 201, created);
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/financial-summary$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, buildFinancialSummary(event));
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/refunds\/summary$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, buildRefundsSummary());
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/refunds$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(response, 200, []);
    return true;
  }

  if (method === "GET" && (params = match(/^\/events\/([^/]+)\/congregation-statuses$/))) {
    const event = readEvent(params[1]);

    if (!event) {
      sendJson(response, 404, { message: "Evento não encontrado." });
      return true;
    }

    sendJson(
      response,
      200,
      listCongregations(event.circuitId).map((congregation) =>
        congregation.id === CONG_JARDIM_ID
          ? buildCongregationStatus(params[1], congregation.id, readListStatus(params[1]), touchedLists.has(params[1]))
          : buildCongregationStatus(params[1], congregation.id, "FINALIZED", true),
      ),
    );
    return true;
  }

  if (
    (method === "GET" || method === "PATCH") &&
    (params = match(/^\/events\/([^/]+)\/congregation-statuses\/([^/]+)$/))
  ) {
    const [, eventId, congregationId] = params;

    if (method === "PATCH") {
      const body = await readJson(request);

      // Mesmo cuidado do status do evento: so a lista exclusiva do teste aceita escrita.
      if (!mutableCongregationListStatuses.has(eventId)) {
        sendJson(response, 409, { message: "Esta lista da API simulada não aceita mudança de status." });
        return true;
      }

      mutableCongregationListStatuses.set(eventId, body?.status ?? "PENDING");
      touchedLists.add(eventId);
    }

    sendJson(
      response,
      200,
      buildCongregationStatus(eventId, congregationId, readListStatus(eventId), touchedLists.has(eventId)),
    );
    return true;
  }

  if (method === "POST" && path === "/auth/logout") {
    logoutsByToken.set(token, (logoutsByToken.get(token) ?? 0) + 1);
    sendEmpty(response, 204);
    return true;
  }

  if (method === "GET" && (params = match(/^\/__logouts\/([^/]+)$/))) {
    sendJson(response, 200, { count: logoutsByToken.get(params[1]) ?? 0 });
    return true;
  }

  if (method === "DELETE" && (params = match(/^\/__logouts\/([^/]+)$/))) {
    logoutsByToken.delete(params[1]);
    sendEmpty(response, 204);
    return true;
  }

  if (method === "DELETE" && (params = match(/^\/__e2e-state\/([^/]+)$/))) {
    resetMutableState(params[1]);
    sendEmpty(response, 204);
    return true;
  }

  return false;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);

  if (request.method === "GET" && url.pathname === "/health") {
    sendEmpty(response, 204);
    return;
  }

  if (request.method === "DELETE" && url.pathname === "/__requests") {
    passwordResetRequests.length = 0;
    sendEmpty(response, 204);
    return;
  }

  if (request.method === "GET" && url.pathname === "/__requests") {
    sendJson(response, 200, { passwordResetRequests });
    return;
  }

  if (request.method === "GET" && url.pathname === "/__resets") {
    sendJson(response, 200, { passwordResets });
    return;
  }

  if (request.method === "POST" && url.pathname === "/auth/password-reset-requests") {
    passwordResetRequests.push(await readJson(request));
    sendEmpty(response, 204);
    return;
  }

  if (request.method === "POST" && url.pathname === "/auth/password-reset-verifications") {
    const body = await readJson(request);

    if (!body) {
      sendJson(response, 400, { message: "Corpo inválido." });
      return;
    }

    sendEmpty(response, statusForToken(body.token, "verify"));
    return;
  }

  if (request.method === "POST" && url.pathname === "/auth/password-resets") {
    const body = await readJson(request);

    if (!body) {
      sendJson(response, 400, { message: "Corpo inválido." });
      return;
    }

    // A URL crua e guardada para o teste provar que o token nao viajou na query
    // string — ela entra em log de acesso, no historico e no `Referer`.
    passwordResets.push({ body, requestUrl: request.url });

    const status = statusForToken(body.token, "reset");

    if (status === 204 && TOKEN_BEHAVIOR[body.token]?.consumable) {
      consumedTokens.add(body.token);
    }

    sendEmpty(response, status);
    return;
  }

  if (await handleShellRoute(request, response, url)) return;

  // O log diz qual rota faltou: tela sem rota simulada mostra erro ou esqueleto, e sem o
  // caminho a causa fica escondida.
  console.error(`Rota não simulada no E2E: ${request.method} ${url.pathname}${url.search}`);
  sendJson(response, 404, { message: "Rota não simulada no E2E." });
});

server.listen(port, "127.0.0.1");

process.on("SIGTERM", () => server.close());
