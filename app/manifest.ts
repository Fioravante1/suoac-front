import type { MetadataRoute } from "next";

import { buildAppManifest } from "@/app/config/manifest";

export default function manifest(): MetadataRoute.Manifest {
  return buildAppManifest();
}
