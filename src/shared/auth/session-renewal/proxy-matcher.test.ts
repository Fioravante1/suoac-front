import { unstable_doesMiddlewareMatch as doesProxyMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";

import { config } from "../../../../proxy";

/** O `matcher` decide quem passa pela renovação da sessão. */
describe("matcher do proxy", () => {
  it.each([
    "/dashboard",
    "/api/users/me",
    "/api/events/selected",
    "/api/circuits/c1/passengers?page=1",
    "/api/events/e1/passengers/export?format=pdf",
  ])("cobre %s", (url) => {
    expect(doesProxyMatch({ config, nextConfig: {}, url })).toBe(true);
  });

  it.each(["/_next/static/chunks/main.js", "/sw.js", "/icons/icon-192.png"])("deixa %s de fora", (url) => {
    expect(doesProxyMatch({ config, nextConfig: {}, url })).toBe(false);
  });
});
