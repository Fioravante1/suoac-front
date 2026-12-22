import { describe, expect, it } from "vitest";

import { buildAppManifest } from "./manifest";

describe("buildAppManifest", () => {
  it("declara nome, modo standalone, start_url e ícones exigidos para instalação PWA", () => {
    const manifest = buildAppManifest();

    expect(manifest.name).toBe("SUOAC");
    expect(manifest.short_name).toBe("SUOAC");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/dashboard");
    expect(manifest.scope).toBe("/");
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/icons/icon-192.png", sizes: "192x192", purpose: "any" }),
        expect.objectContaining({ src: "/icons/icon-512.png", sizes: "512x512", purpose: "any" }),
        expect.objectContaining({ src: "/icons/icon-maskable-512.png", sizes: "512x512", purpose: "maskable" }),
      ]),
    );
  });
});
