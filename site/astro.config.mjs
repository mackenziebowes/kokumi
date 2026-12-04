// @ts-check
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  output: "static",
  site: process.env.SITE_URL ?? "http://localhost:4321",
  trailingSlash: "never",
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    worker: { format: "es" },
    optimizeDeps: { exclude: ["@mbsi/material-engine"] },
    resolve: {
      alias: { "@": path.resolve(src) },
    },
    server: {
      fs: {
        allow: [path.resolve(src, ".."), "/home/mpb/dev/products/mbsi/material-engine"],
      },
    },
  },
});
