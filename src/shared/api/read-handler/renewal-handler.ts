import "server-only";

import { z } from "zod";

import { assertRenewalSucceeded } from "../http-client/http-client";

import { createReadHandler } from "./create-read-handler";

/**
 * A renovacao que as leituras de uma aba dividem (`renewOnce`). Quem renova e o proxy, antes de chegar aqui,
 * como em qualquer rota; esta so conta como terminou. Com o token ainda valido, nada e renovado.
 */
export const renewalHandler = createReadHandler(z.object({}), assertRenewalSucceeded);
