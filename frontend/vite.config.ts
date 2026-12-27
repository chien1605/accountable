import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The end-to-end tests run the app on their own ports. uvicorn reads UVICORN_PORT itself.
const apiPort = process.env.UVICORN_PORT ?? "8000";
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: webPort,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
