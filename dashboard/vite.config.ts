import path from "node:path"
import { fileURLToPath } from "node:url"
import type { IncomingMessage, ServerResponse } from "node:http"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

import { loadBoard } from "./server/load.ts"

const src = fileURLToPath(new URL("./src", import.meta.url))

function boardApi(): Plugin {
  const handle = (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    if (url.pathname !== "/api/board") {
      next()
      return
    }
    const days = Number(url.searchParams.get("days") ?? "14")
    void loadBoard(days).then(
      (board) => {
        res.statusCode = 200
        res.setHeader("content-type", "application/json; charset=utf-8")
        res.setHeader("cache-control", "no-store")
        res.end(JSON.stringify(board))
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : "Board request failed"
        res.statusCode = 502
        res.setHeader("content-type", "application/json; charset=utf-8")
        res.end(JSON.stringify({ error: message }))
      },
    )
  }
  return {
    name: "kokumi-board",
    configureServer(server) {
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), boardApi()],
  resolve: {
    alias: {
      "@": path.resolve(src),
    },
  },
})
