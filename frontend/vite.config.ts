import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The end-to-end tests run the app on their own ports. uvicorn reads UVICORN_PORT itself.
const apiPort = process.env.UVICORN_PORT ?? "8000";
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);

export default defineConfig({
  plugins: [react()],
  // A cache for each port. Vite allows one dev server per cache, and the tests start their
  // own beside the one you have open.
  cacheDir: `node_modules/.vite/${webPort}`,
  server: {
    host: "127.0.0.1",
    port: webPort,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    // An it.only left behind would skip the others in its file and still pass.
    allowOnly: false,
    coverage: {
      // Every source file counts, whether or not a test loads it.
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**"],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
