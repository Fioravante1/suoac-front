import { describe, expectTypeOf, it } from "vitest";

import type { ApiSchemas, DtoFor } from ".";

interface Trip {
  title: string;
  venue: string | null;
  publishedAt?: string | null;
  status: "OPEN" | "CLOSED";
}

type TripResponse = { title: string; venue: string | null; publishedAt: string | null; status: "OPEN" | "CLOSED" };

/** Quem confere estes casos e o `yarn typecheck`: cada `@ts-expect-error` falha se o erro deixar de existir. */
describe("DtoFor", () => {
  it("devolve o DTO quando a API atende ao model, com campos a mais e opcionais", () => {
    expectTypeOf<DtoFor<Trip, TripResponse & { seats: number }>>().toEqualTypeOf<TripResponse & { seats: number }>();
    expectTypeOf<DtoFor<Trip, Omit<TripResponse, "publishedAt"> & { publishedAt?: string }>>().not.toBeNever();
  });

  it("recusa campo que sumiu da API, mesmo opcional no model", () => {
    // @ts-expect-error `title` nao esta na resposta
    expectTypeOf<DtoFor<Trip, Omit<TripResponse, "title">>>();
    // @ts-expect-error `publishedAt` nao esta na resposta
    expectTypeOf<DtoFor<Trip, Omit<TripResponse, "publishedAt">>>();
  });

  it("recusa nulo e valor que o model nao conhece", () => {
    // @ts-expect-error `title` pode vir nulo
    expectTypeOf<DtoFor<Trip, Omit<TripResponse, "title"> & { title: string | null }>>();
    // @ts-expect-error `ARCHIVED` nao existe no model
    expectTypeOf<DtoFor<Trip, Omit<TripResponse, "status"> & { status: "OPEN" | "ARCHIVED" }>>();
  });
});

describe("ApiSchemas", () => {
  it("traz o corpo de erro com os campos que as telas leem", () => {
    expectTypeOf<ApiSchemas["ErrorResponse"]["message"]>().toEqualTypeOf<string | string[]>();
    expectTypeOf<ApiSchemas["ErrorResponse"]["code"]>().toEqualTypeOf<string | undefined>();
  });
});
