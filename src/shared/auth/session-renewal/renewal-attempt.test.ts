import { describe, expect, it } from "vitest";

import { readRenewalAttempt, toRenewalKey, withoutRenewalAttempt, withRenewalAttempt } from "./renewal-attempt";

const URL_WITH_QUERY = new URL("https://suoac.test/events?page=2");

describe("anotação da tentativa", () => {
  it.each([null, "recusado"])("vai e volta pelo endereço, com o token %s", async (token) => {
    const attempt = {
      refusals: 1,
      userKey: await toRenewalKey("user-1"),
      refusedTokenKey: token && (await toRenewalKey(token)),
    };
    const annotated = withRenewalAttempt(URL_WITH_QUERY, attempt);

    expect(readRenewalAttempt(annotated)).toEqual(attempt);
    expect(withoutRenewalAttempt(annotated).href).toBe(URL_WITH_QUERY.href);
  });

  it("não leva a conta nem o token no endereço", async () => {
    const key = await toRenewalKey("token-secreto");

    expect(key).toHaveLength(16);
    expect(key).not.toContain("secreto");
    expect(await toRenewalKey("token-secreto")).toBe(key);
    expect(await toRenewalKey("outro-token")).not.toBe(key);
  });

  it.each(["", "1", "x.y", "1.curto", "10.aaaaaaaaaaaaaaaa"])("ignora o valor malformado %j", (value) => {
    const url = new URL(URL_WITH_QUERY);
    url.searchParams.set("_renewal", value);

    expect(readRenewalAttempt(url)).toBeNull();
  });
});
